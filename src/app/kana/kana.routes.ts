import { Routes } from '@angular/router';

import { ROUTES } from 'app/@shared/constants/routes.constant';
import { RouteEnum } from 'app/@shared/enums/route.enum';
import { kanjiDisabledGuard } from './guards/kanji-disabled.guard';
import { KanaComponent } from './pages/kana/kana.component';

export default [
  {
    path: ROUTES[RouteEnum.Kana].path,
    component: KanaComponent,
    title: ROUTES[RouteEnum.Kana].title,
  },
  {
    path: ROUTES[RouteEnum.Kanji].path,
    canActivate: [kanjiDisabledGuard],
    loadComponent: () => import('./pages/kanji/kanji.component').then((m) => m.KanjiComponent),
    title: ROUTES[RouteEnum.Kanji].title,
  },
  {
    path: ROUTES[RouteEnum.KanaWords].path,
    loadComponent: () =>
      import('./pages/kana-words/kana-words.component').then((m) => m.KanaWordsComponent),
    title: ROUTES[RouteEnum.KanaWords].title,
  },
] satisfies Routes;
