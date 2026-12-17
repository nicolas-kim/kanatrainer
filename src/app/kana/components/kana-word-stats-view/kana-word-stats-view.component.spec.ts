import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KANA_WORDS } from 'app/kana/constants/kana-words.constant';
import { SrsStat } from 'app/kana/models/srs-stat.model';
import { SettingsService } from 'app/kana/services/settings.service';
import { KanaWordStatsService } from 'app/kana/services/kana-word-stats.service';
import { KanaWordStatsViewComponent } from './kana-word-stats-view.component';

const [A, B, C] = KANA_WORDS.filter((w) => w.script === 'hiragana' && w.level === 1);

describe('KanaWordStatsViewComponent', () => {
  let fixture: ComponentFixture<KanaWordStatsViewComponent>;
  let stats: ReturnType<typeof signal<Record<string, SrsStat>>>;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const text = (e: Element): string => e.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  beforeEach(() => {
    stats = signal<Record<string, SrsStat>>({});
    TestBed.configureTestingModule({
      imports: [KanaWordStatsViewComponent],
      providers: [
        provideTranslateService(),
        { provide: KanaWordStatsService, useValue: { stats } },
        { provide: SettingsService, useValue: { font: signal('noto-sans') } },
      ],
    });
    fixture = TestBed.createComponent(KanaWordStatsViewComponent);
    fixture.detectChanges();
  });

  it('shows the empty state when there are no stats', () => {
    expect(el().querySelector('.kana-word-stats-view__empty')).not.toBeNull();
    expect(el().querySelectorAll('.kana-word-stats-view__level')).toHaveLength(0);
  });

  it('groups accuracy by level', () => {
    stats.set({ [A.key]: { seen: 2, correct: 1 }, [B.key]: { seen: 2, correct: 2 } });
    fixture.detectChanges();

    const rows = el().querySelectorAll('.kana-word-stats-view__level');

    expect(rows).toHaveLength(1);
    expect(text(rows[0])).toContain('75%');
    expect(el().querySelector('.kana-word-stats-view__empty')).toBeNull();
  });

  it('omits levels whose words were never seen', () => {
    stats.set({ [A.key]: { seen: 0, correct: 0 } });
    fixture.detectChanges();

    expect(el().querySelectorAll('.kana-word-stats-view__level')).toHaveLength(0);
  });

  it('lists weakest words seen twice or more', () => {
    stats.set({
      [A.key]: { seen: 2, correct: 2 },
      [B.key]: { seen: 4, correct: 1 },
      [C.key]: { seen: 1, correct: 0 },
    });
    fixture.detectChanges();

    const items = Array.from(el().querySelectorAll('.kana-word-stats-view__weak-item'));

    expect(items).toHaveLength(2);
    expect(text(items[0])).toContain(B.kana);
    expect(text(items[0])).toContain('25%');
    expect(text(items[1])).toContain(A.kana);
  });

  it('ignores stats for unknown words', () => {
    stats.set({ 'hiragana:ないことば': { seen: 3, correct: 0 } });
    fixture.detectChanges();

    expect(el().querySelectorAll('.kana-word-stats-view__level')).toHaveLength(0);
    expect(el().querySelectorAll('.kana-word-stats-view__weak-item')).toHaveLength(0);
  });
});
