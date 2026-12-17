import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanjiLessonData, JlptLevel } from 'app/kana/models/kanji-data.model';
import { LevelStatus } from 'app/kana/models/kanji-question.model';
import { KanjiDataService } from 'app/kana/services/kanji-data.service';
import { KanjiLessonSelectionService } from 'app/kana/services/kanji-lesson-selection.service';
import { KanjiLessonPickerComponent } from './kanji-lesson-picker.component';

const LESSONS: KanjiLessonData[] = [
  { level: 4, lesson: 1, kanji: ['会'], questionCount: 4 },
  { level: 5, lesson: 1, kanji: ['日', '月'], questionCount: 7 },
  { level: 5, lesson: 2, kanji: ['火'], questionCount: 3 },
];

describe('KanjiLessonPickerComponent', () => {
  let fixture: ComponentFixture<KanjiLessonPickerComponent>;
  let selection: { isActive: jest.Mock; toggle: jest.Mock; setLevel: jest.Mock };
  let indexStatus: ReturnType<typeof signal<LevelStatus>>;
  let statuses: Partial<Record<JlptLevel, LevelStatus>>;
  let data: { ensureLevel: jest.Mock; loadIndex: jest.Mock };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    selection = {
      isActive: jest.fn().mockReturnValue(false),
      toggle: jest.fn(),
      setLevel: jest.fn(),
    };
    indexStatus = signal<LevelStatus>('ready');
    statuses = {};
    data = { ensureLevel: jest.fn(), loadIndex: jest.fn() };
    TestBed.configureTestingModule({
      imports: [KanjiLessonPickerComponent],
      providers: [
        provideTranslateService(),
        { provide: KanjiLessonSelectionService, useValue: selection },
        {
          provide: KanjiDataService,
          useValue: {
            lessons: signal(LESSONS),
            indexStatus,
            levelStatus: (l: JlptLevel) => statuses[l] ?? 'idle',
            ...data,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(KanjiLessonPickerComponent);
    fixture.detectChanges();
  });

  it('renders one block per level, N5 first', () => {
    const blocks = el().querySelectorAll('.kanji-lesson-picker__level');

    expect(blocks).toHaveLength(2);
    expect(blocks[0].querySelector('h3')?.textContent).toContain('kanji.level');
    expect(blocks[0].querySelectorAll('p-togglebutton')).toHaveLength(2);
    expect(blocks[1].querySelectorAll('p-togglebutton')).toHaveLength(1);
    expect(blocks[0].querySelector('.kanji-fallback')?.textContent).toContain('日月');
  });

  it('toggles a lesson', () => {
    const host = el().querySelectorAll('p-togglebutton')[1];
    const tile = host.querySelector('button, [role="button"]') ?? host;

    (tile as HTMLElement).click();

    expect(selection.toggle).toHaveBeenCalledWith(5, 2);
  });

  it('selects and clears a whole level', () => {
    (el().querySelectorAll('.kanji-lesson-picker__none')[0] as HTMLElement).click();
    (el().querySelectorAll('.kanji-lesson-picker__all')[1] as HTMLElement).click();

    expect(selection.setLevel).toHaveBeenCalledWith(5, false);
    expect(selection.setLevel).toHaveBeenCalledWith(4, true);
  });

  it('shows a retry button for a level that failed', () => {
    statuses = { 4: 'error' };
    fixture = TestBed.createComponent(KanjiLessonPickerComponent);
    fixture.detectChanges();

    const retry = el().querySelector('.kanji-lesson-picker__retry') as HTMLElement;
    retry.click();

    expect(data.ensureLevel).toHaveBeenCalledWith(4);
  });

  it('shows a spinner for a level whose file is loading', () => {
    statuses = { 5: 'loading' };
    fixture = TestBed.createComponent(KanjiLessonPickerComponent);
    fixture.detectChanges();

    const blocks = el().querySelectorAll('.kanji-lesson-picker__level');
    const loading = blocks[0].querySelector('.kanji-lesson-picker__level-loading');
    expect(loading?.textContent).toContain('kanji.lessons.levelLoading');
    expect(loading?.querySelector('.pi-spinner')).not.toBeNull();
    expect(blocks[1].querySelector('.kanji-lesson-picker__level-loading')).toBeNull();
  });

  it('shows a loading line while the index loads', () => {
    indexStatus.set('loading');
    fixture.detectChanges();

    expect(el().querySelector('.kanji-lesson-picker__status')).not.toBeNull();
    expect(el().querySelectorAll('.kanji-lesson-picker__level')).toHaveLength(0);
  });

  it('shows a retry button when the index failed', () => {
    indexStatus.set('error');
    fixture.detectChanges();

    (el().querySelector('.kanji-lesson-picker__index-retry') as HTMLElement).click();

    expect(data.loadIndex).toHaveBeenCalled();
  });
});
