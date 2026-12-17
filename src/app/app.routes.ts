import { Routes } from '@angular/router';
import { RouteEnum } from 'app/@shared/enums/route.enum';
import { ROUTES } from 'app/@shared/constants/routes.constant';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: ROUTES[RouteEnum.Kana].fullPath },
  { path: '', loadChildren: () => import('./kana/kana.routes') },
  {
    path: ROUTES[RouteEnum.Sources].path,
    loadComponent: () => import('./sources/sources.component').then((m) => m.SourcesComponent),
    title: ROUTES[RouteEnum.Sources].title,
  },
  { path: '**', redirectTo: ROUTES[RouteEnum.Kana].fullPath },
];
