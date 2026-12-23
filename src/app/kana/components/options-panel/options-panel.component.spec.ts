import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { KanjiStatsService } from 'app/kana/services/kanji-stats.service';
import { SettingsService } from 'app/kana/services/settings.service';
import { SrsStatsService } from 'app/kana/services/srs-stats.service';
import { KanaWordStatsService } from 'app/kana/services/kana-word-stats.service';
import { OptionsPanelComponent } from './options-panel.component';

describe('OptionsPanelComponent', () => {
  let fixture: ComponentFixture<OptionsPanelComponent>;
  let settings: {
    font: unknown;
    showHint: unknown;
    kanjiFurigana: unknown;
    setFont: jest.Mock;
    toggleHint: jest.Mock;
    toggleKanjiFurigana: jest.Mock;
  };
  let stats: { reset: jest.Mock };
  let kanaWordStats: { reset: jest.Mock };
  let kanjiStats: { reset: jest.Mock };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const q = (sel: string): HTMLElement | null => el().querySelector(sel);
  const click = (sel: string): void => {
    (q(sel) as HTMLElement).click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    settings = {
      font: signal(KanaFont.NotoSans),
      showHint: signal(false),
      kanjiFurigana: signal(true),
      setFont: jest.fn(),
      toggleHint: jest.fn(),
      toggleKanjiFurigana: jest.fn(),
    };
    stats = { reset: jest.fn() };
    kanaWordStats = { reset: jest.fn() };
    kanjiStats = { reset: jest.fn() };
    TestBed.configureTestingModule({
      imports: [OptionsPanelComponent],
      providers: [
        provideTranslateService(),
        { provide: SettingsService, useValue: settings },
        { provide: SrsStatsService, useValue: stats },
        { provide: KanaWordStatsService, useValue: kanaWordStats },
        { provide: KanjiStatsService, useValue: kanjiStats },
      ],
    });
    fixture = TestBed.createComponent(OptionsPanelComponent);
    fixture.detectChanges();
  });

  it('calls setFont when a font option is picked', () => {
    const options = Array.from(
      el().querySelectorAll('p-selectbutton [role="radio"], p-selectbutton .p-togglebutton'),
    );

    (options[1] as HTMLElement).click();

    expect(settings.setFont).toHaveBeenCalledWith(KanaFont.NotoSerif);
  });

  it('renders one option per font, including Shippori Antique', () => {
    const options = el().querySelectorAll('p-selectbutton .p-togglebutton');

    expect(options).toHaveLength(4);
    expect(options[3].textContent).toContain('fonts.shippori-antique');
    expect(options[3].querySelector('.kana-font--shippori-antique')).not.toBeNull();
  });

  it('calls setFont with Shippori Antique when its option is picked', () => {
    const options = Array.from(
      el().querySelectorAll('p-selectbutton [role="radio"], p-selectbutton .p-togglebutton'),
    );

    (options[3] as HTMLElement).click();

    expect(settings.setFont).toHaveBeenCalledWith(KanaFont.ShipporiAntique);
  });

  it('labels the font picker group with the visible font label', () => {
    const group = q('p-selectbutton') as HTMLElement;
    const labelId = group.getAttribute('aria-labelledby') as string;

    expect(group.getAttribute('role')).toBe('group');
    expect(labelId).toBeTruthy();
    expect(el().querySelector(`#${labelId}`)?.textContent?.trim()).toBe('options.font');
  });

  it('calls toggleHint when the hint toggle is clicked', () => {
    (q('.options-panel__hint p-togglebutton') as HTMLElement).click();

    expect(settings.toggleHint).toHaveBeenCalled();
  });

  it('asks for confirmation before resetting', () => {
    click('.options-panel__reset');

    expect(stats.reset).not.toHaveBeenCalled();
    expect(q('.options-panel__confirm')).not.toBeNull();
  });

  it('moves focus to the confirm button when the prompt opens', async () => {
    click('.options-panel__reset');
    await fixture.whenStable();

    expect(document.activeElement).toBe(q('.options-panel__confirm'));
  });

  it('returns focus to the reset button when the prompt closes', async () => {
    click('.options-panel__reset');
    await fixture.whenStable();
    click('.options-panel__cancel');
    await fixture.whenStable();

    expect(document.activeElement).toBe(q('.options-panel__reset'));
  });

  it('resets stats and hides the prompt on confirm', () => {
    click('.options-panel__reset');
    click('.options-panel__confirm');

    expect(stats.reset).toHaveBeenCalledTimes(1);
    expect(q('.options-panel__confirm')).toBeNull();
  });

  it('hides the prompt without resetting on cancel', () => {
    click('.options-panel__reset');
    click('.options-panel__cancel');

    expect(stats.reset).not.toHaveBeenCalled();
    expect(q('.options-panel__confirm')).toBeNull();
    expect(q('.options-panel__reset')).not.toBeNull();
  });

  describe('kana-words variant', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('variant', 'kana-words');
      fixture.detectChanges();
    });

    it('kana-words variant hides the hint toggle', () => {
      expect(q('.options-panel__hint')).toBeNull();
    });

    it('kana-words variant hides the furigana toggle', () => {
      expect(q('.options-panel__furigana')).toBeNull();
    });

    it('kana-words variant shows the kana words reset prompt', () => {
      click('.options-panel__reset');

      expect(q('.options-panel__prompt')?.textContent).toContain('options.confirmPromptKanaWords');
    });

    it('kana-words variant resets kana word stats only', () => {
      click('.options-panel__reset');
      click('.options-panel__confirm');

      expect(kanaWordStats.reset).toHaveBeenCalledTimes(1);
      expect(stats.reset).not.toHaveBeenCalled();
    });
  });

  describe('kanji variant', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('variant', 'kanji');
      fixture.detectChanges();
    });

    it('hides the hint toggle', () => {
      expect(q('.options-panel__hint')).toBeNull();
    });

    it('calls toggleKanjiFurigana when the furigana toggle is clicked', () => {
      click('.options-panel__furigana p-togglebutton');

      expect(settings.toggleKanjiFurigana).toHaveBeenCalled();
    });

    it('kanji variant resets kanji stats', () => {
      click('.options-panel__reset');
      expect(q('.options-panel__prompt')?.textContent).toContain('options.confirmPromptKanji');
      click('.options-panel__confirm');

      expect(kanjiStats.reset).toHaveBeenCalledTimes(1);
      expect(stats.reset).not.toHaveBeenCalled();
      expect(kanaWordStats.reset).not.toHaveBeenCalled();
    });
  });
});
