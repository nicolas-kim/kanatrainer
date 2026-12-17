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
    path: ROUTES[RouteEnum.Words].path,
    loadComponent: () => import('./pages/words/words.component').then((m) => m.WordsComponent),
    title: ROUTES[RouteEnum.Words].title,
  },
] satisfies Routes;
