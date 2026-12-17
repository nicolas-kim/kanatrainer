import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { Dialog } from 'primeng/dialog';

import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { KANA_ROW_GROUPS } from 'app/kana/constants/kana-groups.constant';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaSelectionService } from 'app/kana/services/kana-selection.service';
import { SettingsService } from 'app/kana/services/settings.service';
import { KanaGridComponent } from './kana-grid.component';

describe('KanaGridComponent', () => {
  let fixture: ComponentFixture<KanaGridComponent>;
  let selection: { toggleRow: jest.Mock; setRows: jest.Mock; isActive: jest.Mock };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const toggles = (): HTMLElement[] => Array.from(el().querySelectorAll('p-togglebutton'));

  afterEach(() => localStorage.clear());

  beforeEach(() => {
    selection = {
      toggleRow: jest.fn(),
      setRows: jest.fn(),
      isActive: jest.fn(
        (script: Script, row: KanaRow) => script === Script.Hiragana && row === KanaRow.K,
      ),
    };
    TestBed.configureTestingModule({
      imports: [KanaGridComponent],
      providers: [
        provideTranslateService(),
        { provide: KanaSelectionService, useValue: selection },
      ],
    });
    fixture = TestBed.createComponent(KanaGridComponent);
    fixture.detectChanges();
  });

  it('renders one toggle per row group', () => {
    expect(toggles()).toHaveLength(KANA_ROW_GROUPS.length);
  });

  it('renders the grid title as the section heading', () => {
    expect(el().querySelector('h2')?.textContent?.trim()).toBe('grid.title');
  });

  it('labels each toggle with its first glyph and row name', () => {
    const index = KANA_ROW_GROUPS.findIndex(
      (g) => g.script === Script.Hiragana && g.row === KanaRow.K,
    );

    expect(toggles()[index].textContent?.replace(/\s+/g, ' ').trim()).toBe('か kana.rows.k');
  });

  it('draws the tile glyphs in the selected kana typeface', () => {
    const glyphs = (): HTMLElement[] => Array.from(el().querySelectorAll('.kana-grid__tile-glyph'));
    const settings = TestBed.inject(SettingsService);
    settings.setFont(KanaFont.NotoSans);
    fixture.detectChanges();

    expect(glyphs()).toHaveLength(KANA_ROW_GROUPS.length);
    expect(glyphs().every((g) => g.classList.contains('kana-font--noto-sans'))).toBe(true);

    settings.setFont(KanaFont.ShipporiAntique);
    fixture.detectChanges();

    expect(glyphs().every((g) => g.classList.contains('kana-font--shippori-antique'))).toBe(true);
    expect(glyphs().some((g) => g.classList.contains('kana-font--noto-sans'))).toBe(false);
  });

  it('renders a heading per script', () => {
    expect(el().querySelectorAll('.kana-grid__script')).toHaveLength(2);
  });

  it('calls toggleRow with the group script and row when a toggle is clicked', () => {
    const index = KANA_ROW_GROUPS.findIndex(
      (g) => g.script === Script.Katakana && g.row === KanaRow.S,
    );

    toggles()[index].click();

    expect(selection.toggleRow).toHaveBeenCalledWith(Script.Katakana, KanaRow.S);
  });

  it.each([
    ['All', 0, Script.Hiragana, true, '.kana-grid__all'],
    ['All', 1, Script.Katakana, true, '.kana-grid__all'],
    ['None', 0, Script.Hiragana, false, '.kana-grid__none'],
    ['None', 1, Script.Katakana, false, '.kana-grid__none'],
  ])('%s button of section %i calls setRows(%s, %s)', (_, section, script, on, selector) => {
    const button = el().querySelectorAll(selector)[section] as HTMLElement;

    button.click();

    expect(selection.setRows).toHaveBeenCalledWith(script, on);
    expect(selection.toggleRow).not.toHaveBeenCalled();
  });

  it('labels the All/None buttons visibly and names the script for assistive tech', () => {
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      scripts: { hiragana: 'Hiragana' },
      grid: {
        all: 'All',
        none: 'None',
        allLabel: 'Select all {{script}} rows',
        noneLabel: 'Select none of the {{script}} rows',
      },
    });
    translate.use('en');
    fixture.detectChanges();

    const all = el().querySelector('.kana-grid__all') as HTMLElement;
    const none = el().querySelector('.kana-grid__none') as HTMLElement;

    expect(all.textContent?.trim()).toBe('All');
    expect(all.getAttribute('aria-label')).toBe('Select all Hiragana rows');
    expect(none.textContent?.trim()).toBe('None');
    expect(none.getAttribute('aria-label')).toBe('Select none of the Hiragana rows');
  });

  it('renders only the hiragana and katakana sections', () => {
    expect(el().querySelectorAll('.kana-grid__script')).toHaveLength(2);
    expect(el().textContent).not.toContain('scripts.kanji');
  });

  it('reflects the active state', async () => {
    await fixture.whenStable();
    fixture.detectChanges();

    const active = toggles().filter((t) => t.getAttribute('aria-pressed') === 'true');

    expect(active).toHaveLength(1);
    expect(active[0].textContent).toContain('か');
  });

  describe('chart popup', () => {
    const chartButtons = (): HTMLElement[] =>
      Array.from(el().querySelectorAll<HTMLElement>('button.kana-grid__chart'));
    const dialog = (): Dialog => fixture.debugElement.query(By.directive(Dialog)).componentInstance;
    const chart = (): Element | null => document.body.querySelector('kat-kana-chart');

    function close(): void {
      dialog().visibleChange.emit(false);
      dialog().onHide.emit({});
      fixture.detectChanges();
    }

    it('shows a Chart button per kana script', () => {
      expect(chartButtons()).toHaveLength(2);
      expect(chartButtons()[0].textContent?.trim()).toBe('chart.open');
      expect(chartButtons()[0].getAttribute('aria-label')).toBe('chart.openLabel');
    });

    it('scrolls the chart inside a compact overlay scrollbar', () => {
      chartButtons()[0].click();
      fixture.detectChanges();

      const scrollbar = chart()?.closest('ng-scrollbar');
      expect(scrollbar).not.toBeNull();
      expect(scrollbar?.getAttribute('appearance')).toBe('compact');
      expect(scrollbar?.closest('.p-dialog-content')).not.toBeNull();
    });
    it('caps the popup width to the viewport', () => {
      expect(dialog().style).toMatchObject({ width: 'fit-content', maxWidth: '96vw' });
    });
    it('starts closed', () => {
      expect(chart()).toBeNull();
    });

    it('opens the chart for the clicked script', () => {
      chartButtons()[1].click();
      fixture.detectChanges();

      expect(chart()).not.toBeNull();
      expect(chart()?.querySelectorAll('table')).toHaveLength(3);
    });

    it('opens hiragana after katakana', () => {
      chartButtons()[1].click();
      fixture.detectChanges();
      close();

      chartButtons()[0].click();
      fixture.detectChanges();

      expect(chart()?.querySelectorAll('table')).toHaveLength(2);
    });

    it('returns focus to the Chart button on close', () => {
      const trigger = chartButtons()[1];
      trigger.focus();
      trigger.click();
      fixture.detectChanges();
      (document.body.querySelector('[role="dialog"] button') as HTMLElement | null)?.focus();

      close();

      expect(document.activeElement).toBe(trigger);
    });
  });
});
