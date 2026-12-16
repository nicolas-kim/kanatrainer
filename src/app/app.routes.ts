import { Routes } from '@angular/router';
import { RouteEnum } from 'app/@shared/enums/route.enum';
import { ROUTES } from 'app/@shared/constants/routes.constant';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: ROUTES[RouteEnum.Trainer].fullPath },
  { path: '', loadChildren: () => import('./kana/kana.routes') },
  { path: '**', redirectTo: ROUTES[RouteEnum.Trainer].fullPath },
];
