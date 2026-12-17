import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { NgScrollbar } from 'ngx-scrollbar';

import { ROUTES } from 'app/@shared/constants/routes.constant';
import { RouteEnum } from 'app/@shared/enums/route.enum';
import { FEATURE_FLAGS_TOKEN } from 'app/kana/constants/feature-flags.constant';

@Component({
  selector: 'kat-root',
  imports: [NgScrollbar, RouterLink, RouterLinkActive, RouterOutlet, TranslatePipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  protected readonly kanaPath = ROUTES[RouteEnum.Kana].fullPath;
  protected readonly kanaWordsPath = ROUTES[RouteEnum.KanaWords].fullPath;
  protected readonly kanjiPath = ROUTES[RouteEnum.Kanji].fullPath;
  protected readonly sourcesPath = ROUTES[RouteEnum.Sources].fullPath;
  protected readonly flags = inject(FEATURE_FLAGS_TOKEN);
}
