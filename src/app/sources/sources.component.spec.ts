import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import enUS from '../../assets/i18n/en-US.json';
import { SourcesComponent } from './sources.component';

describe('SourcesComponent', () => {
  let fixture: ComponentFixture<SourcesComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SourcesComponent],
      providers: [provideTranslateService()],
    });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en-US', enUS);
    translate.use('en-US');
    fixture = TestBed.createComponent(SourcesComponent);
    fixture.detectChanges();
  });

  it('links every source and licence', () => {
    const el = fixture.nativeElement as HTMLElement;
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));

    expect(hrefs).toEqual(
      expect.arrayContaining([
        'https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project',
        'https://www.edrdg.org/wiki/index.php/KANJIDIC_Project',
        'https://www.edrdg.org/edrdg/licence.html',
        'https://github.com/scriptin/jmdict-simplified',
        'https://tatoeba.org',
        'https://tatoeba.org/en/terms_of_use',
        'https://www.tanos.co.uk/jlpt/',
        'https://github.com/davidluzgouveia/kanji-data',
      ]),
    );
    expect(el.textContent).toContain('CC BY-SA 4.0');
  });

  it('links the JLPT lists to CC BY without a version', () => {
    const el = fixture.nativeElement as HTMLElement;
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));

    expect(hrefs).toContain('https://creativecommons.org/licenses/by/');
    expect(hrefs).not.toContain('https://creativecommons.org/licenses/by/4.0/legalcode');
  });

  it('translates section names and descriptive link labels', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    for (const label of [
      'JMdict/EDICT and KANJIDIC (EDRDG)',
      'JLPT kanji lists (Jonathan Waller)',
      'JMdict/EDICT project',
      'KANJIDIC project',
      'EDRDG licence',
      'Tatoeba terms of use',
    ]) {
      expect(text).toContain(label);
    }
  });

  it('takes no descriptive text from the code', () => {
    TestBed.inject(TranslateService).setTranslation('en-US', {});
    const untranslated = TestBed.createComponent(SourcesComponent);
    untranslated.detectChanges();
    const text = (untranslated.nativeElement as HTMLElement).textContent ?? '';

    for (const label of ['EDRDG licence', 'KANJIDIC project', 'Tatoeba terms of use', 'JLPT']) {
      expect(text).not.toContain(label);
    }
    expect(text).toContain('sources.edrdg.name');
  });

  it('opens every external link in a new tab safely', () => {
    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a'),
    );

    expect(links.length).toBeGreaterThan(0);
    for (const a of links) {
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toBe('noopener');
    }
  });
});
