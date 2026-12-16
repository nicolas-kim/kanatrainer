import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { ROUTES } from 'app/@shared/constants/routes.constant';
import { RouteEnum } from 'app/@shared/enums/route.enum';
import { FEATURE_FLAGS_TOKEN } from 'app/kana/constants/feature-flags.constant';

export const kanjiDisabledGuard: CanActivateFn = () =>
  inject(FEATURE_FLAGS_TOKEN).kanji ||
  inject(Router).createUrlTree([ROUTES[RouteEnum.Trainer].fullPath]);
