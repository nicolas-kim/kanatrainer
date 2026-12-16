import { TestBed } from '@angular/core/testing';
import { FaviconThemeService } from './favicon-theme.service';

/** A prefers-color-scheme query whose result the test can flip, like the OS theme. */
class FakeSchemeQuery {
  private readonly listeners = new Set<(event: MediaQueryListEvent) => void>();

  constructor(public matches: boolean) {}

  addEventListener(_type: 'change', listener: (event: MediaQueryListEvent) => void): void {
    this.listeners.add(listener);
  }

  removeEventListener(_type: 'change', listener: (event: MediaQueryListEvent) => void): void {
    this.listeners.delete(listener);
  }

  get listenerCount(): number {
    return this.listeners.size;
  }

  switchTo(dark: boolean): void {
    this.matches = dark;
    this.listeners.forEach((listener) => listener({ matches: dark } as MediaQueryListEvent));
  }
}

describe('FaviconThemeService', () => {
  let query: FakeSchemeQuery;
  let originalMatchMedia: typeof window.matchMedia;

  const addIconLink = (): HTMLLinkElement => {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.setAttribute('href', 'favicon.svg');
    document.head.appendChild(link);
    return link;
  };

  const start = (): void => {
    TestBed.configureTestingModule({});
    TestBed.inject(FaviconThemeService).start();
  };

  beforeEach(() => {
    query = new FakeSchemeQuery(false);
    originalMatchMedia = window.matchMedia;
    window.matchMedia = jest.fn((media: string) => {
      expect(media).toBe('(prefers-color-scheme: dark)');
      return query as unknown as MediaQueryList;
    });
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    document.head.querySelectorAll('link[rel="icon"]').forEach((link) => link.remove());
  });

  it('should point the icon at the light favicon when the scheme is light', () => {
    // Arrange
    const link = addIconLink();

    // Act
    start();

    // Assert
    expect(link.getAttribute('href')).toBe('favicon.svg?scheme=light');
  });

  it('should point the icon at the dark favicon when the scheme is dark', () => {
    // Arrange
    query.matches = true;
    const link = addIconLink();

    // Act
    start();

    // Assert
    expect(link.getAttribute('href')).toBe('favicon.svg?scheme=dark');
  });

  it('should update the icon when the scheme changes while the page is open', () => {
    // Arrange
    const link = addIconLink();
    start();

    // Act
    query.switchTo(true);
    const afterDark = link.getAttribute('href');
    query.switchTo(false);

    // Assert
    expect(afterDark).toBe('favicon.svg?scheme=dark');
    expect(link.getAttribute('href')).toBe('favicon.svg?scheme=light');
  });

  it('should stop listening when the app is destroyed', () => {
    // Arrange
    addIconLink();
    start();

    // Act
    TestBed.resetTestingModule();

    // Assert
    expect(query.listenerCount).toBe(0);
  });

  it('should do nothing when the page has no SVG icon link', () => {
    // Act + Assert
    expect(() => start()).not.toThrow();
    expect(query.listenerCount).toBe(0);
  });
});
