import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([
          { path: 'trainer', children: [] },
          { path: 'words', children: [] },
        ]),
        provideTranslateService(),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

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

  it('header links to kana and words', async () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const links = Array.from(compiled.querySelectorAll<HTMLAnchorElement>('nav a'));

    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/trainer', '/words']);

    await TestBed.inject(Router).navigateByUrl('/words');
    fixture.detectChanges();

    expect(links[1].getAttribute('aria-current')).toBe('page');
    expect(links[0].getAttribute('aria-current')).toBeNull();
  });
});
