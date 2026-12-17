import { RouteEnum } from 'app/@shared/enums/route.enum';
import { Route } from 'app/@shared/models/route.model';

export const ROUTES: Record<RouteEnum, Route> = {
  [RouteEnum.Default]: { fullPath: '/kana', path: 'kana', title: 'kana.title' },
  [RouteEnum.Kana]: { fullPath: '/kana', path: 'kana', title: 'kana.title' },
  [RouteEnum.Kanji]: { fullPath: '/kanji', path: 'kanji', title: 'kanji.title' },
  [RouteEnum.KanaWords]: { fullPath: '/kana-words', path: 'kana-words', title: 'kanaWords.title' },
  [RouteEnum.Sources]: { fullPath: '/sources', path: 'sources', title: 'sources.title' },
};
