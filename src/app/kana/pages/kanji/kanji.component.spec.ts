import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanjiComponent } from './kanji.component';

describe('KanjiComponent', () => {
  let fixture: ComponentFixture<KanjiComponent>;
  let host: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [KanjiComponent],
      providers: [provideTranslateService(), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(KanjiComponent);
    fixture.detectChanges();
    host = fixture.nativeElement;
  });

  it('renders card, picker, options (kanji variant) and stats', () => {
    expect(host.querySelector('kat-kanji-card')).not.toBeNull();
    expect(host.querySelector('kat-kanji-lesson-picker')).not.toBeNull();
    expect(host.querySelector('kat-options-panel')).not.toBeNull();
    expect(host.querySelector('kat-kanji-stats-view')).not.toBeNull();
    expect(host.querySelector('.options-panel__hint')).toBeNull();
  });
});
