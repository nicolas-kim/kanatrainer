import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideTranslateService, TranslateLoader, TranslationObject } from '@ngx-translate/core';
import { Observable, ReplaySubject } from 'rxjs';

import { CustomTitleStrategy } from './custom-title.strategy';

@Component({ template: '' })
class BlankComponent {}

const TRANSLATIONS: TranslationObject = {
  title: 'Kana Trainer',
  trainer: { title: 'Trainer' },
  kanji: { title: 'Kanji' },
};

class DeferredLoader implements TranslateLoader {
  readonly response = new ReplaySubject<TranslationObject>(1);

  getTranslation(): Observable<TranslationObject> {
    return this.response;
  }

  resolve(): void {
    this.response.next(TRANSLATIONS);
    this.response.complete();
  }
}

describe('CustomTitleStrategy', () => {
  let loader: DeferredLoader;
  let harness: RouterTestingHarness;
  let title: Title;

  beforeEach(async () => {
    loader = new DeferredLoader();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'trainer', component: BlankComponent, title: 'trainer.title' },
          { path: 'kanji', component: BlankComponent, title: 'kanji.title' },
          { path: 'missing', component: BlankComponent, title: 'nope.title' },
          { path: 'untitled', component: BlankComponent },
        ]),
        { provide: TitleStrategy, useClass: CustomTitleStrategy },
        provideTranslateService({
          loader: { provide: TranslateLoader, useValue: loader },
          defaultLanguage: 'en-US',
        }),
      ],
    });
    title = TestBed.inject(Title);
    title.setTitle('initial');
    harness = await RouterTestingHarness.create();
  });

  it('resolves the page title once translations finish loading after navigation', async () => {
    await harness.navigateByUrl('/trainer');

    expect(title.getTitle()).not.toContain('trainer.title');

    loader.resolve();

    expect(title.getTitle()).toBe('Trainer | Kana Trainer');
  });

  it('lets a later navigation supersede a pending title', async () => {
    const setTitle = jest.spyOn(title, 'setTitle');
    await harness.navigateByUrl('/trainer');
    await harness.navigateByUrl('/kanji');

    loader.resolve();

    expect(setTitle).toHaveBeenCalledTimes(1);
    expect(title.getTitle()).toBe('Kanji | Kana Trainer');
  });

  it('uses the translations directly once they are loaded', async () => {
    loader.resolve();

    await harness.navigateByUrl('/kanji');

    expect(title.getTitle()).toBe('Kanji | Kana Trainer');
  });

  it('falls back to the app title when the route title key is missing', async () => {
    loader.resolve();

    await harness.navigateByUrl('/missing');

    expect(title.getTitle()).toBe('Kana Trainer');
  });

  it('uses the app title for a route without a title', async () => {
    loader.resolve();

    await harness.navigateByUrl('/untitled');

    expect(title.getTitle()).toBe('Kana Trainer');
  });
});
