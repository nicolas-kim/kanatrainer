import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { routes } from './app.routes';

describe('app routes', () => {
  it('redirects direct navigation to the disabled kanji URL to the trainer', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideTranslateService()],
    });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/kanji');

    expect(TestBed.inject(Location).path()).toBe('/trainer');
    expect((harness.routeNativeElement as HTMLElement).tagName.toLowerCase()).not.toBe('kat-kanji');
  });

  it('navigates to /words and renders the words page', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideTranslateService()],
    });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/words');

    expect((harness.routeNativeElement as HTMLElement).tagName).toBe('KAT-WORDS');
  });
});
