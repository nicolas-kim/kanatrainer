import { TestBed } from '@angular/core/testing';

import { LocalStorageService } from 'app/@core/services/local-storage.service';
import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { SettingsService } from './settings.service';

const KEY = 'kt.settings';

describe('SettingsService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  function create(): SettingsService {
    return TestBed.inject(SettingsService);
  }

  it('uses defaults when storage is empty', () => {
    const service = create();

    expect(service.font()).toBe(KanaFont.NotoSans);
    expect(service.showHint()).toBe(false);
  });

  it('setFont updates the signal and persists', () => {
    const service = create();

    service.setFont(KanaFont.Handwriting);
    TestBed.tick();

    expect(service.font()).toBe(KanaFont.Handwriting);
    expect(JSON.parse(localStorage.getItem(KEY) as string)).toEqual({
      font: KanaFont.Handwriting,
      showHint: false,
    });
  });

  it('accepts and persists the Shippori Antique font across instances', () => {
    const first = create();
    first.setFont(KanaFont.ShipporiAntique);
    TestBed.tick();

    expect(JSON.parse(localStorage.getItem(KEY) as string).font).toBe('shippori-antique');

    TestBed.resetTestingModule();

    expect(create().font()).toBe(KanaFont.ShipporiAntique);
  });

  it('toggleHint flips the flag and persists', () => {
    const service = create();

    service.toggleHint();
    TestBed.tick();

    expect(service.showHint()).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEY) as string).showHint).toBe(true);
  });

  it('a new instance re-reads persisted settings', () => {
    const first = create();
    first.setFont(KanaFont.NotoSerif);
    first.toggleHint();
    TestBed.tick();

    TestBed.resetTestingModule();
    const second = create();

    expect(second.font()).toBe(KanaFont.NotoSerif);
    expect(second.showHint()).toBe(true);
  });

  it.each([['not json{'], ['42'], ['null'], ['"str"']])(
    'falls back to defaults for stored %s',
    (raw) => {
      localStorage.setItem(KEY, raw);

      const service = create();

      expect(service.font()).toBe(KanaFont.NotoSans);
      expect(service.showHint()).toBe(false);
    },
  );

  it('falls back to defaults for invalid field values', () => {
    localStorage.setItem(KEY, JSON.stringify({ font: 'comic-sans', showHint: 'yes' }));

    const service = create();

    expect(service.font()).toBe(KanaFont.NotoSans);
    expect(service.showHint()).toBe(false);
  });

  it('keeps the valid field when the other is invalid', () => {
    localStorage.setItem(KEY, JSON.stringify({ font: 'comic-sans', showHint: true }));

    const service = create();

    expect(service.font()).toBe(KanaFont.NotoSans);
    expect(service.showHint()).toBe(true);
  });

  it('keeps a valid font when showHint is missing', () => {
    localStorage.setItem(KEY, JSON.stringify({ font: KanaFont.NotoSerif }));

    const service = create();

    expect(service.font()).toBe(KanaFont.NotoSerif);
    expect(service.showHint()).toBe(false);
  });

  it('does not throw when storage throws', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });

    const service = create();
    service.toggleHint();

    expect(() => TestBed.tick()).not.toThrow();
    expect(service.showHint()).toBe(true);
    expect(TestBed.inject(LocalStorageService)).toBeTruthy();
  });
});
