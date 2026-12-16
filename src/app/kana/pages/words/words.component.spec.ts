import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { WordsComponent } from './words.component';

describe('WordsComponent', () => {
  let fixture: ComponentFixture<WordsComponent>;
  let host: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [WordsComponent],
      providers: [provideTranslateService()],
    });
    fixture = TestBed.createComponent(WordsComponent);
    fixture.detectChanges();
    host = fixture.nativeElement;
  });

  it('renders card, level picker, options (words variant) and stats', () => {
    // Assert
    expect(host.querySelector('kat-word-card')).not.toBeNull();
    expect(host.querySelector('kat-word-level-picker')).not.toBeNull();
    expect(host.querySelector('kat-options-panel')).not.toBeNull();
    expect(host.querySelector('kat-word-stats-view')).not.toBeNull();
    expect(host.querySelector('.options-panel__hint')).toBeNull();
  });
});
