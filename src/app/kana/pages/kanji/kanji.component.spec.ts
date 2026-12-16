import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanjiComponent } from './kanji.component';

describe('KanjiComponent', () => {
  it('creates and renders the coming-soon key', () => {
    TestBed.configureTestingModule({
      imports: [KanjiComponent],
      providers: [provideTranslateService()],
    });
    const fixture = TestBed.createComponent(KanjiComponent);

    fixture.detectChanges();

    expect(fixture.componentInstance).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('kanji.comingSoon');
  });
});
