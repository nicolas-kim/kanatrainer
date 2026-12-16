import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { NgScrollbar } from 'ngx-scrollbar';

import { ROUTES } from 'app/@shared/constants/routes.constant';
import { RouteEnum } from 'app/@shared/enums/route.enum';

@Component({
  selector: 'kat-root',
  imports: [NgScrollbar, RouterLink, RouterLinkActive, RouterOutlet, TranslatePipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  protected readonly trainerPath = ROUTES[RouteEnum.Trainer].fullPath;
  protected readonly wordsPath = ROUTES[RouteEnum.Words].fullPath;
}
