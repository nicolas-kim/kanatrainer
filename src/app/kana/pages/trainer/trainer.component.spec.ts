import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { FlashcardComponent } from 'app/kana/components/flashcard/flashcard.component';
import { KanaGridComponent } from 'app/kana/components/kana-grid/kana-grid.component';
import { OptionsPanelComponent } from 'app/kana/components/options-panel/options-panel.component';
import { StatsViewComponent } from 'app/kana/components/stats-view/stats-view.component';
import { TrainerComponent } from './trainer.component';

describe('TrainerComponent', () => {
  let fixture: ComponentFixture<TrainerComponent>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [TrainerComponent],
      providers: [provideTranslateService()],
    });
    fixture = TestBed.createComponent(TrainerComponent);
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
