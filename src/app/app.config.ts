import { HttpClient, provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  LOCALE_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter, TitleStrategy } from '@angular/router';
import { provideTranslateService, TranslateLoader } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { provideScrollbarOptions } from 'ngx-scrollbar';
import { providePrimeNG } from 'primeng/config';
import { PRIMENG_PRESET } from './@core/constants/primeng-preset.constant';
import { FaviconThemeService } from './@core/services/favicon-theme.service';
import { CustomTitleStrategy } from './@core/strategies/custom-title.strategy';
import { routes } from './app.routes';

const httpLoaderFactory: (http: HttpClient) => TranslateHttpLoader = (http: HttpClient) =>
  new TranslateHttpLoader(http, './assets/i18n/');

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({
      eventCoalescing: true,
    }),
    provideRouter(routes),
    { provide: TitleStrategy, useClass: CustomTitleStrategy },
    provideAppInitializer(() => inject(FaviconThemeService).start()),
    providePrimeNG({
      theme: {
        preset: PRIMENG_PRESET,
      },
    }),
    provideHttpClient(withFetch()),
    provideTranslateService({
      loader: {
        provide: TranslateLoader,
        useFactory: httpLoaderFactory,
        deps: [HttpClient],
      },
      defaultLanguage: 'en-US',
    }),
    provideScrollbarOptions({
      orientation: 'vertical',
      hoverOffset: true,
    }),
    {
      provide: LOCALE_ID,
      useValue: 'en-US',
    },
  ],
};
