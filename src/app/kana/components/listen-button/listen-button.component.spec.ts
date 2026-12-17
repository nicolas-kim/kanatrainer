import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { SpeechService } from 'app/@core/services/speech.service';
import { ListenButtonComponent } from './listen-button.component';

describe('ListenButtonComponent', () => {
  let fixture: ComponentFixture<ListenButtonComponent>;
  const available = signal(true);
  const speak = jest.fn();

  beforeEach(() => {
    available.set(true);
    speak.mockReset();
    TestBed.configureTestingModule({
      imports: [ListenButtonComponent],
      providers: [
        provideTranslateService(),
        { provide: SpeechService, useValue: { available, speak } },
      ],
    });
    fixture = TestBed.createComponent(ListenButtonComponent);
    fixture.componentRef.setInput('text', 'ねこ');
    fixture.componentRef.setInput('label', 'speech.listenWord');
    fixture.detectChanges();
  });

  const button = (): HTMLButtonElement | null =>
    (fixture.nativeElement as HTMLElement).querySelector('button');

  it('reads its text aloud on click', () => {
    button()?.click();

    expect(speak).toHaveBeenCalledWith('ねこ');
  });

  it('is absent when no Japanese voice is available', () => {
    available.set(false);
    fixture.detectChanges();

    expect(button()).toBeNull();
  });
});
