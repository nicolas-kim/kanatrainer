import { RouteEnum } from 'app/@shared/enums/route.enum';
import { Route } from 'app/@shared/models/route.model';

export const ROUTES: Record<RouteEnum, Route> = {
  [RouteEnum.Default]: { fullPath: '/trainer', path: 'trainer', title: 'trainer.title' },
  [RouteEnum.Trainer]: { fullPath: '/trainer', path: 'trainer', title: 'trainer.title' },
  [RouteEnum.Kanji]: { fullPath: '/kanji', path: 'kanji', title: 'kanji.title' },
  [RouteEnum.Words]: { fullPath: '/words', path: 'words', title: 'words.title' },
};
