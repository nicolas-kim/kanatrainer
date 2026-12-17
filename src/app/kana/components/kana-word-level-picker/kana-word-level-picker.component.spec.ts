import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { KanaWordLevelSelectionService } from 'app/kana/services/kana-word-level-selection.service';
import { KanaWordLevelPickerComponent } from './kana-word-level-picker.component';

describe('KanaWordLevelPickerComponent', () => {
  let fixture: ComponentFixture<KanaWordLevelPickerComponent>;
  let selection: {
    isActive: jest.Mock;
    toggle: jest.Mock;
    setAll: jest.Mock;
    countFor: jest.Mock;
  };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const tiles = (): HTMLElement[] => Array.from(el().querySelectorAll('p-togglebutton'));

  beforeEach(() => {
    selection = {
      isActive: jest.fn().mockReturnValue(false),
      toggle: jest.fn(),
      setAll: jest.fn(),
      countFor: jest.fn().mockReturnValue(42),
    };
    TestBed.configureTestingModule({
      imports: [KanaWordLevelPickerComponent],
      providers: [
        provideTranslateService(),
        { provide: KanaWordLevelSelectionService, useValue: selection },
      ],
    });
    fixture = TestBed.createComponent(KanaWordLevelPickerComponent);
    fixture.detectChanges();
  });

  it('renders 5 level tiles per script with counts', () => {
    expect(tiles()).toHaveLength(10);
    expect(tiles()[0].textContent).toContain('kanaWords.levels.level');
    expect(selection.countFor).toHaveBeenCalledWith('hiragana', 1);
    expect(selection.countFor).toHaveBeenCalledWith('katakana', 5);
  });

  it('shows the level number and count in each tile', () => {
    const tile = tiles()[0];

    expect(tile.querySelector('.kana-word-level-picker__tile-level')?.textContent).toContain(
      'kanaWords.levels.level',
    );
    expect(tile.querySelector('.kana-word-level-picker__tile-count')?.textContent).toContain(
      'kanaWords.levels.count',
    );
  });

  it('gives every tile and bulk button a script-specific accessible name', () => {
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      scripts: { hiragana: 'Hiragana', katakana: 'Katakana' },
      kanaWords: {
        levels: {
          tileLabel: '{{script}} level {{level}}, {{count}} words',
          allLabel: 'Select all {{script}} levels',
          noneLabel: 'Clear all {{script}} levels',
        },
      },
    });
    translate.use('en');
    fixture.detectChanges();
    const labels = Array.from(el().querySelectorAll('p-togglebutton')).map((b) =>
      b.getAttribute('aria-label'),
    );
    const bulk = Array.from(el().querySelectorAll('.kana-word-level-picker__bulk button')).map(
      (b) => b.getAttribute('aria-label'),
    );

    expect(labels).toHaveLength(10);
    expect(new Set(labels).size).toBe(10);
    expect(labels[0]).toBe('Hiragana level 1, 42 words');
    expect(labels[5]).toBe('Katakana level 1, 42 words');
    expect(bulk).toContain('Select all Katakana levels');
    expect(bulk).toContain('Clear all Hiragana levels');
  });

  it('toggling a tile calls toggle(script, level)', () => {
    const tile = tiles()[7].querySelector('button, [role="button"]') ?? tiles()[7];

    (tile as HTMLElement).click();

    expect(selection.toggle).toHaveBeenCalledWith('katakana', 3);
  });

  it('None clears that script only', () => {
    const none = el().querySelectorAll('.kana-word-level-picker__none');

    (none[1] as HTMLElement).click();

    expect(selection.setAll).toHaveBeenCalledTimes(1);
    expect(selection.setAll).toHaveBeenCalledWith('katakana', false);
  });
});
