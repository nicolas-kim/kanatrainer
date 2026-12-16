import { inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { catchError, EMPTY, map, Observable, Subject, switchMap } from 'rxjs';

const APP_TITLE_KEY = 'title';

@Injectable()
export class CustomTitleStrategy extends TitleStrategy {
  protected readonly title = inject(Title);
  protected readonly translateService = inject(TranslateService);

  private readonly navigations = new Subject<RouterStateSnapshot>();

  constructor() {
    super();
    // switchMap: a newer navigation cancels a title still waiting for translations to load.
    this.navigations
      .pipe(
        switchMap((snapshot) => this.resolveTitle(snapshot)),
        takeUntilDestroyed(),
      )
      .subscribe((title) => this.title.setTitle(title));
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.navigations.next(snapshot);
  }

  /** `get` waits for a pending translation load, unlike `instant` which returns the raw key. */
  private resolveTitle(snapshot: RouterStateSnapshot): Observable<string> {
    const pageKey = this.buildTitle(snapshot);
    const keys = pageKey ? [APP_TITLE_KEY, pageKey] : [APP_TITLE_KEY];
    return this.translateService.get(keys).pipe(
      map((translations: Record<string, string>) => {
        const appTitle = translations[APP_TITLE_KEY];
        const pageTitle = pageKey ? translations[pageKey] : undefined;
        // A missing key translates to itself.
        return pageTitle && pageTitle !== pageKey ? `${pageTitle} | ${appTitle}` : appTitle;
      }),
      // Translations failed to load: keep the static <title> from index.html.
      catchError(() => EMPTY),
    );
  }
}
