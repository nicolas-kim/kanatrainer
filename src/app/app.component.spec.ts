import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { FEATURE_FLAGS_TOKEN } from 'app/kana/constants/feature-flags.constant';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;

  const setup = async (kanji: boolean): Promise<void> => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([
          { path: 'kana', children: [] },
          { path: 'kanji', children: [] },
          { path: 'kana-words', children: [] },
        ]),
        provideTranslateService(),
        { provide: FEATURE_FLAGS_TOKEN, useValue: { kanji } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  const navHrefs = (): (string | null)[] =>
    Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('nav a'),
    ).map((a) => a.getAttribute('href'));

  beforeEach(() => setup(true));

  it('should create the app', () => {
    expect(component).toBeTruthy();
  });

  it('should render a router-outlet', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
  });

  it('should render the app title as the page heading', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent?.trim()).toBe('title');
  });

  it('wraps the whole page in one compact overlay scrollbar', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const scrollbar = compiled.querySelector('ng-scrollbar');

    expect(scrollbar).not.toBeNull();
    expect(scrollbar?.getAttribute('appearance')).toBe('compact');
    expect(scrollbar?.querySelector('header')).not.toBeNull();
    expect(scrollbar?.querySelector('router-outlet')).not.toBeNull();
  });

  it('header links to kana, kana words and kanji', async () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const links = Array.from(compiled.querySelectorAll<HTMLAnchorElement>('nav a'));

    expect(navHrefs()).toEqual(['/kana', '/kana-words', '/kanji']);

    await TestBed.inject(Router).navigateByUrl('/kana-words');
    fixture.detectChanges();

    expect(links[1].getAttribute('aria-current')).toBe('page');
    expect(links[0].getAttribute('aria-current')).toBeNull();
  });

  it('shows the Kanji link when the flag is on', () => {
    expect(navHrefs()).toContain('/kanji');
  });

  it('hides it when the flag is off', async () => {
    TestBed.resetTestingModule();
    await setup(false);

    expect(navHrefs()).toEqual(['/kana', '/kana-words']);
  });

  it('renders the footer credit with a Sources link', () => {
    const footer = (fixture.nativeElement as HTMLElement).querySelector('footer');

    expect(footer?.textContent).toContain('footer.credit');
    expect(footer?.querySelector('a')?.getAttribute('href')).toBe('/sources');
  });
});
