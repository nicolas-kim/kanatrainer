import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** A link shown either as is (a proper name, a domain, a licence name) or by an i18n key. */
type ExternalLink = { href: string } & ({ label: string } | { labelKey: string });

interface Licence {
  label: string;
  href: string;
}

interface Source {
  /** i18n key prefix: `sources.<key>.name` names the source, `.use` says what it is used for. */
  key: string;
  licence: Licence | null;
  links: ExternalLink[];
}

const CC_BY_SA: Licence = {
  label: 'CC BY-SA 4.0',
  href: 'https://creativecommons.org/licenses/by-sa/4.0/legalcode',
};

const SOURCES: Source[] = [
  {
    key: 'edrdg',
    licence: CC_BY_SA,
    links: [
      {
        labelKey: 'sources.edrdg.jmdictLink',
        href: 'https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project',
      },
      {
        labelKey: 'sources.edrdg.kanjidicLink',
        href: 'https://www.edrdg.org/wiki/index.php/KANJIDIC_Project',
      },
      { labelKey: 'sources.edrdg.licenceLink', href: 'https://www.edrdg.org/edrdg/licence.html' },
    ],
  },
  {
    key: 'jmdictSimplified',
    licence: CC_BY_SA,
    links: [{ label: 'jmdict-simplified', href: 'https://github.com/scriptin/jmdict-simplified' }],
  },
  {
    key: 'tatoeba',
    licence: {
      label: 'CC BY 2.0 FR',
      href: 'https://creativecommons.org/licenses/by/2.0/fr/legalcode',
    },
    links: [
      { label: 'tatoeba.org', href: 'https://tatoeba.org' },
      { labelKey: 'sources.tatoeba.termsLink', href: 'https://tatoeba.org/en/terms_of_use' },
    ],
  },
  {
    key: 'jlpt',
    // Waller states no licence version
    licence: { label: 'CC BY', href: 'https://creativecommons.org/licenses/by/' },
    links: [
      { label: 'tanos.co.uk/jlpt', href: 'https://www.tanos.co.uk/jlpt/' },
      { label: 'kanji-data', href: 'https://github.com/davidluzgouveia/kanji-data' },
    ],
  },
  {
    key: 'fonts',
    licence: { label: 'SIL OFL 1.1', href: 'https://openfontlicense.org' },
    links: [
      { label: 'Noto Sans JP', href: 'https://fonts.google.com/noto/specimen/Noto+Sans+JP' },
      { label: 'Noto Serif JP', href: 'https://fonts.google.com/noto/specimen/Noto+Serif+JP' },
      { label: 'Klee One', href: 'https://fonts.google.com/specimen/Klee+One' },
      { label: 'Shippori Antique', href: 'https://fonts.google.com/specimen/Shippori+Antique' },
    ],
  },
];

@Component({
  selector: 'kat-sources',
  imports: [TranslatePipe],
  templateUrl: './sources.component.html',
  styleUrl: './sources.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SourcesComponent {
  protected readonly sources = SOURCES;

  protected labelKey(link: ExternalLink): string | null {
    return 'labelKey' in link ? link.labelKey : null;
  }

  protected label(link: ExternalLink): string {
    return 'label' in link ? link.label : '';
  }
}
