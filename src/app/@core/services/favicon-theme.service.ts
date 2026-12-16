import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';

/**
 * Keeps the tab icon in step with the colour scheme while the page stays open.
 *
 * favicon.svg picks its colours with a prefers-color-scheme media query, but browsers draw a
 * favicon once and keep that image. Pointing the icon link at a URL that names the current scheme
 * makes the browser fetch and draw it again whenever the scheme changes.
 */
@Injectable({ providedIn: 'root' })
export class FaviconThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  start(): void {
    const link = this.document.head.querySelector<HTMLLinkElement>(
      'link[rel="icon"][type="image/svg+xml"]',
    );
    const view = this.document.defaultView;
    if (!link || !view?.matchMedia) {
      return;
    }

    const baseHref = (link.getAttribute('href') ?? '').split('?')[0];
    const darkScheme = view.matchMedia('(prefers-color-scheme: dark)');
    const apply = (dark: boolean): void =>
      link.setAttribute('href', `${baseHref}?scheme=${dark ? 'dark' : 'light'}`);
    const onChange = (event: MediaQueryListEvent): void => apply(event.matches);

    apply(darkScheme.matches);
    darkScheme.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => darkScheme.removeEventListener('change', onChange));
  }
}
