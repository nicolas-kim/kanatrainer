import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { FEATURE_FLAGS_TOKEN } from 'app/kana/constants/feature-flags.constant';
import { routes } from './app.routes';

describe('app routes', () => {
  it('serves /kanji with the default flags', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideTranslateService()],
    });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/kanji');

    expect(TestBed.inject(Location).path()).toBe('/kanji');
    expect((harness.routeNativeElement as HTMLElement).tagName.toLowerCase()).toBe('kat-kanji');
  });

  it('redirects /kanji to the kana page when the flag is off', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideTranslateService(),
        { provide: FEATURE_FLAGS_TOKEN, useValue: { kanji: false } },
      ],
    });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/kanji');

    expect(TestBed.inject(Location).path()).toBe('/kana');
  });

  it('navigates to /sources and renders the sources page', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideTranslateService()],
    });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/sources');

    expect(TestBed.inject(Location).path()).toBe('/sources');
    expect((harness.routeNativeElement as HTMLElement).tagName).toBe('KAT-SOURCES');
  });

  it('sends the old /trainer URL to the kana page', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideTranslateService()],
    });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/trainer');

    expect(TestBed.inject(Location).path()).toBe('/kana');
    expect((harness.routeNativeElement as HTMLElement).tagName).toBe('KAT-KANA');
  });

  it('navigates to /kana-words and renders the kana words page', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideTranslateService()],
    });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/kana-words');

    expect((harness.routeNativeElement as HTMLElement).tagName).toBe('KAT-KANA-WORDS');
  });
});
