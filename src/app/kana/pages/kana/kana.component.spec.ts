import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { FlashcardComponent } from 'app/kana/components/flashcard/flashcard.component';
import { KanaGridComponent } from 'app/kana/components/kana-grid/kana-grid.component';
import { OptionsPanelComponent } from 'app/kana/components/options-panel/options-panel.component';
import { StatsViewComponent } from 'app/kana/components/stats-view/stats-view.component';
import { KanaComponent } from './kana.component';

describe('KanaComponent', () => {
  let fixture: ComponentFixture<KanaComponent>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [KanaComponent],
      providers: [provideTranslateService()],
    });
    fixture = TestBed.createComponent(KanaComponent);
    fixture.detectChanges();
  });

  it('creates', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it.each([FlashcardComponent, KanaGridComponent, OptionsPanelComponent, StatsViewComponent])(
    'composes %p',
    (type) => {
      const found = fixture.debugElement.query((d) => d.componentInstance instanceof type);

      expect(found).not.toBeNull();
    },
  );
});
