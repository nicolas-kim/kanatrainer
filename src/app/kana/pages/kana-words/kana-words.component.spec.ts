import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanaWordsComponent } from './kana-words.component';

describe('KanaWordsComponent', () => {
  let fixture: ComponentFixture<KanaWordsComponent>;
  let host: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [KanaWordsComponent],
      providers: [provideTranslateService()],
    });
    fixture = TestBed.createComponent(KanaWordsComponent);
    fixture.detectChanges();
    host = fixture.nativeElement;
  });

  it('renders card, level picker, options (kana-words variant) and stats', () => {
    // Assert
    expect(host.querySelector('kat-kana-word-card')).not.toBeNull();
    expect(host.querySelector('kat-kana-word-level-picker')).not.toBeNull();
    expect(host.querySelector('kat-options-panel')).not.toBeNull();
    expect(host.querySelector('kat-kana-word-stats-view')).not.toBeNull();
    expect(host.querySelector('.options-panel__hint')).toBeNull();
  });
});
