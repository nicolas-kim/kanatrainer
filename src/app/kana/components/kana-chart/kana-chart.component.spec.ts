import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { Script } from 'app/kana/enums/script.enum';
import { SettingsService } from 'app/kana/services/settings.service';
import { KanaChartComponent } from './kana-chart.component';

describe('KanaChartComponent', () => {
  let fixture: ComponentFixture<KanaChartComponent>;
  let font: WritableSignal<KanaFont>;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const glyphs = (): HTMLElement[] => Array.from(el().querySelectorAll('.kana-chart__glyph'));
  const cellOf = (glyph: string): HTMLElement | undefined =>
    Array.from(el().querySelectorAll<HTMLElement>('td')).find(
      (td) => td.querySelector('.kana-chart__glyph')?.textContent?.trim() === glyph,
    );

  function render(script: Script): void {
    fixture.componentRef.setInput('script', script);
    fixture.detectChanges();
  }

  beforeEach(() => {
    font = signal(KanaFont.NotoSans);
    TestBed.configureTestingModule({
      imports: [KanaChartComponent],
      providers: [provideTranslateService(), { provide: SettingsService, useValue: { font } }],
    });
    fixture = TestBed.createComponent(KanaChartComponent);
  });

  it('renders one titled table per hiragana chart table', () => {
    render(Script.Hiragana);

    expect(el().querySelectorAll('table')).toHaveLength(2);
    expect(Array.from(el().querySelectorAll('h3')).map((h) => h.textContent?.trim())).toEqual([
      'chart.tables.basic',
      'chart.tables.combos',
    ]);
  });

  it('renders three tables for katakana', () => {
    render(Script.Katakana);

    expect(el().querySelectorAll('table')).toHaveLength(3);
  });

  it('renders each glyph with its main romaji', () => {
    render(Script.Hiragana);

    expect(cellOf('し')?.querySelector('.kana-chart__romaji')?.textContent?.trim()).toBe('shi');
    expect(cellOf('ん')?.querySelector('.kana-chart__romaji')?.textContent?.trim()).toBe('n');
  });

  it('labels columns and lines with header cells', () => {
    render(Script.Hiragana);
    const basic = el().querySelectorAll('table')[0];

    const cols = Array.from(basic.querySelectorAll('thead th')).map((th) => th.textContent?.trim());
    const lines = Array.from(basic.querySelectorAll('tbody th')).map((th) =>
      th.textContent?.trim(),
    );

    expect(cols.slice(0, 4)).toEqual(['', '', 'k', 's']);
    expect(lines).toEqual(['a', 'i', 'u', 'e', 'o']);
  });

  it('leaves gaps empty', () => {
    render(Script.Hiragana);
    const basic = el().querySelectorAll('table')[0];

    expect(basic.querySelectorAll('.kana-chart__gap')).toHaveLength(9);
  });

  it('applies the selected typeface and switches it live', () => {
    render(Script.Hiragana);
    expect(glyphs().length).toBeGreaterThan(0);
    expect(glyphs().every((g) => g.classList.contains('kana-font--noto-sans'))).toBe(true);

    font.set(KanaFont.ShipporiAntique);
    fixture.detectChanges();

    expect(glyphs().every((g) => g.classList.contains('kana-font--shippori-antique'))).toBe(true);
  });

  it('marks glyphs as Japanese', () => {
    render(Script.Katakana);

    expect(glyphs().every((g) => g.getAttribute('lang') === 'ja')).toBe(true);
  });

  it('makes each table scroll area a named, keyboard-focusable region', () => {
    render(Script.Katakana);
    const sections = Array.from(el().querySelectorAll('.kana-chart__section'));

    expect(sections).toHaveLength(3);
    for (const section of sections) {
      const heading = section.querySelector('h3') as HTMLElement;
      const scroll = section.querySelector('.kana-chart__scroll') as HTMLElement;
      const table = section.querySelector('table') as HTMLElement;

      expect(heading.id).not.toBe('');
      expect(scroll.getAttribute('tabindex')).toBe('0');
      expect(scroll.getAttribute('role')).toBe('region');
      expect(scroll.getAttribute('aria-labelledby')).toBe(heading.id);
      expect(table.getAttribute('aria-labelledby')).toBe(heading.id);
    }
    const ids = sections.map((s) => s.querySelector('h3')?.id);
    expect(new Set(ids).size).toBe(3);
  });

  it('scrolls each table sideways in a horizontal ngx-scrollbar', () => {
    render(Script.Hiragana);
    const areas = Array.from(el().querySelectorAll('.kana-chart__scroll'));

    expect(areas).toHaveLength(2);
    for (const area of areas) {
      expect(area.tagName.toLowerCase()).toBe('ng-scrollbar');
      expect(area.getAttribute('orientation')).toBe('horizontal');
      expect(area.querySelector('table')).not.toBeNull();
    }
  });
});
