import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { SrsStat } from 'app/kana/models/srs-stat.model';
import { SrsStatsService } from 'app/kana/services/srs-stats.service';
import { StatsViewComponent } from './stats-view.component';

describe('StatsViewComponent', () => {
  let fixture: ComponentFixture<StatsViewComponent>;
  let stats: ReturnType<typeof signal<Record<string, SrsStat>>>;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    stats = signal<Record<string, SrsStat>>({});
    TestBed.configureTestingModule({
      imports: [StatsViewComponent],
      providers: [provideTranslateService(), { provide: SrsStatsService, useValue: { stats } }],
    });
    fixture = TestBed.createComponent(StatsViewComponent);
    fixture.detectChanges();
  });

  it('shows the empty state when there are no stats', () => {
    expect(el().querySelector('.stats-view__empty')).not.toBeNull();
    expect(el().querySelectorAll('.stats-view__cell')).toHaveLength(0);
  });

  it('renders a cell per seen char with rounded accuracy, in dataset order', () => {
    // Inserted in first-answered order: katakana, then hiragana か, then あ.
    stats.set({
      カ: { seen: 2, correct: 1 },
      か: { seen: 3, correct: 2 },
      あ: { seen: 1, correct: 1 },
    });
    fixture.detectChanges();

    const cells = Array.from(el().querySelectorAll('.stats-view__cell')).map((c) =>
      c.textContent?.replace(/\s+/g, ' ').trim(),
    );

    expect(cells).toEqual(['あ100%', 'か67%', 'カ50%']);
    expect(el().querySelector('.stats-view__empty')).toBeNull();
  });

  it('sorts glyphs missing from the dataset after known ones', () => {
    stats.set({ 漢: { seen: 1, correct: 0 }, い: { seen: 1, correct: 1 } });
    fixture.detectChanges();

    const glyphs = Array.from(el().querySelectorAll('.stats-view__glyph')).map((g) =>
      g.textContent?.trim(),
    );

    expect(glyphs).toEqual(['い', '漢']);
  });
});
