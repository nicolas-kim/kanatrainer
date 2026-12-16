import { Routes } from '@angular/router';

import { ROUTES } from 'app/@shared/constants/routes.constant';
import { RouteEnum } from 'app/@shared/enums/route.enum';
import { kanjiDisabledGuard } from './guards/kanji-disabled.guard';
import { TrainerComponent } from './pages/trainer/trainer.component';

export default [
  {
    path: ROUTES[RouteEnum.Trainer].path,
    component: TrainerComponent,
    title: ROUTES[RouteEnum.Trainer].title,
  },
  {
    path: ROUTES[RouteEnum.Kanji].path,
    canActivate: [kanjiDisabledGuard],
    loadComponent: () => import('./pages/kanji/kanji.component').then((m) => m.KanjiComponent),
    title: ROUTES[RouteEnum.Kanji].title,
  },
] satisfies Routes;
