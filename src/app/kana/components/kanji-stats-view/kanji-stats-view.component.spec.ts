import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanjiEntryData } from 'app/kana/models/kanji-data.model';
import { SrsStat } from 'app/kana/models/srs-stat.model';
import { KanjiDataService } from 'app/kana/services/kanji-data.service';
import { KanjiStatsService } from 'app/kana/services/kanji-stats.service';
import { KanjiStatsViewComponent } from './kanji-stats-view.component';

const entry = (glyph: string, level: 5 | 4, meaning: string): KanjiEntryData => ({
  glyph,
  level,
  meanings: [meaning, 'other'],
  onyomi: [],
  kunyomi: [],
  strokes: 4,
});
const ENTRIES = new Map([
  ['日', entry('日', 5, 'day')],
  ['月', entry('月', 5, 'month')],
  ['会', entry('会', 4, 'meet')],
]);

describe('KanjiStatsViewComponent', () => {
  let fixture: ComponentFixture<KanjiStatsViewComponent>;
  let stats: ReturnType<typeof signal<Record<string, SrsStat>>>;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const text = (e: Element): string => e.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  beforeEach(() => {
    stats = signal<Record<string, SrsStat>>({});
    TestBed.configureTestingModule({
      imports: [KanjiStatsViewComponent],
      providers: [
        provideTranslateService(),
        { provide: KanjiStatsService, useValue: { stats } },
        { provide: KanjiDataService, useValue: { entry: (g: string) => ENTRIES.get(g) } },
      ],
    });
    fixture = TestBed.createComponent(KanjiStatsViewComponent);
    fixture.detectChanges();
  });

  it('shows the empty state', () => {
    expect(el().querySelector('.kanji-stats-view__empty')).not.toBeNull();
    expect(el().querySelectorAll('.kanji-stats-view__level')).toHaveLength(0);
  });

  it('shows accuracy per level', () => {
    stats.set({
      日: { seen: 2, correct: 1 },
      月: { seen: 2, correct: 2 },
      会: { seen: 1, correct: 0 },
      未: { seen: 5, correct: 0 },
    });
    fixture.detectChanges();

    const rows = el().querySelectorAll('.kanji-stats-view__level');

    expect(rows).toHaveLength(2);
    expect(text(rows[0])).toContain('75%');
    expect(text(rows[1])).toContain('0%');
  });

  it('lists the weakest kanji', () => {
    stats.set({
      日: { seen: 2, correct: 2 },
      月: { seen: 4, correct: 1 },
      会: { seen: 1, correct: 0 },
      未: { seen: 5, correct: 0 },
    });
    fixture.detectChanges();

    const items = Array.from(el().querySelectorAll('.kanji-stats-view__weak-item'));

    expect(items).toHaveLength(2);
    expect(text(items[0])).toContain('月');
    expect(text(items[0])).toContain('month');
    expect(text(items[0])).toContain('25%');
    expect(text(items[1])).toContain('日');
  });
});
