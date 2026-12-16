import { TestBed } from '@angular/core/testing';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { ROUTES } from 'app/@shared/constants/routes.constant';
import { RouteEnum } from 'app/@shared/enums/route.enum';
import { FEATURE_FLAGS_TOKEN } from 'app/kana/constants/feature-flags.constant';
import { kanjiDisabledGuard } from './kanji-disabled.guard';

describe('kanjiDisabledGuard', () => {
  const run = (kanji: boolean): ReturnType<CanActivateFn> => {
    TestBed.configureTestingModule({
      providers: [{ provide: FEATURE_FLAGS_TOKEN, useValue: { kanji } }],
    });
    return TestBed.runInInjectionContext(() => kanjiDisabledGuard({} as never, {} as never));
  };

  it('redirects to the trainer when the kanji flag is off', () => {
    const result = run(false);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      ROUTES[RouteEnum.Trainer].fullPath,
    );
  });

  it('allows activation when the kanji flag is on', () => {
    expect(run(true)).toBe(true);
  });
});
