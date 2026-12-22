import { ChangeDetectionStrategy, Component, computed, effect, inject, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../pipes/translate.pipe';
import { LocalePathPipe } from '../../pipes/locale-path.pipe';
import { LanguageService } from '../../services/language.service';
import { MetaService } from '../../services/meta.service';
import { YouthInterestFormComponent } from './youth-interest-form.component';
import {
  berlinToday,
  formatGroupTime,
  formatYouthDate,
  formatYouthPlace,
  YOUTH,
  YouthSeason,
  youthTrainingAnnounced,
} from './youth.config';

/** One line in "Gut zu wissen": a translation key with params, or a text from the config. */
interface InfoItem {
  key?: string;
  params?: Record<string, string>;
  text?: string;
  href?: string;
}

/** A season in the "Training" section, ready to show. */
interface SeasonView {
  titleKey: string;
  note: string | null;
  days: string;
  place: string;
  mapsUrl: string;
  groups: { group: string; time: string }[];
}

const SITE = 'https://www.nuernberg-renegades.de';

/**
 * The youth teams' page (/jugend). Parents register their child here; the facts come from
 * youth.config.ts and appear once they are filled in.
 */
@Component({
  selector: 'app-youth',
  standalone: true,
  imports: [TranslatePipe, LocalePathPipe, RouterLink, YouthInterestFormComponent],
  templateUrl: './youth.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class YouthComponent implements OnDestroy {
  #meta = inject(MetaService);
  #language = inject(LanguageService);

  readonly #jsonLdId = 'youth-first-training';

  readonly facts = ['who', 'start', 'training', 'cost'];
  readonly steps = ['interest', 'contact', 'first_training'];
  readonly announced = youthTrainingAnnounced();
  /** The first training is today or still ahead (Nürnberg time). */
  readonly firstTrainingAhead = YOUTH.firstTrainingDate !== null && YOUTH.firstTrainingDate >= berlinToday();

  readonly #lang = computed(() => (this.#language.currentLang() === 'en' ? 'en' : 'de') as 'de' | 'en');
  readonly firstDate = computed(() =>
    YOUTH.firstTrainingDate ? formatYouthDate(YOUTH.firstTrainingDate, this.#lang()) : null
  );

  /** The facts that come from the config; the others are plain translations. */
  readonly factValues = computed<Record<string, { value: string; detail?: string } | undefined>>(() => {
    const lang = this.#lang();
    return {
      start: YOUTH.firstTrainingDate ? { value: formatYouthDate(YOUTH.firstTrainingDate, lang, false) } : undefined,
      training: YOUTH.winter
        ? { value: capitalize(YOUTH.winter.days[lang]), detail: YOUTH.winter.place.name }
        : undefined,
    };
  });

  readonly seasons = computed<SeasonView[]>(() => {
    const lang = this.#lang();
    const views: SeasonView[] = [];
    if (YOUTH.winter) views.push(seasonView(YOUTH.winter, 'youth.training.winter', null, lang));
    if (YOUTH.outdoor) {
      views.push(seasonView(YOUTH.outdoor, 'youth.training.outdoor', YOUTH.outdoor.from[lang], lang));
    }
    return views;
  });

  readonly infoItems = computed<InfoItem[]>(() => {
    const lang = this.#lang();
    const items: InfoItem[] = [];
    if (YOUTH.registrationRequired === true) items.push({ key: 'youth.info.registration_required' });
    if (YOUTH.registrationRequired === false) items.push({ key: 'youth.info.registration_not_required' });
    if (YOUTH.freeTrainings !== null) {
      items.push({ key: 'youth.info.free_trainings', params: { count: String(YOUTH.freeTrainings) } });
    }
    if (YOUTH.bringListConfirmed) items.push({ key: 'youth.info.bring' });
    if (YOUTH.parentsNote) items.push({ text: YOUTH.parentsNote[lang] });
    if (YOUTH.coachesCertified) items.push({ key: 'youth.info.coaches_certified' });
    if (YOUTH.childProtectionUrl) {
      items.push({ key: 'youth.info.child_protection_link', href: YOUTH.childProtectionUrl });
    }
    if (YOUTH.competition) items.push({ text: YOUTH.competition[lang] });
    return items;
  });

  constructor() {
    this.#meta.updateMeta({
      titleKey: 'meta.youth.title',
      descriptionKey: 'meta.youth.description',
      path: '/jugend'
    });

    effect(() => this.#updateEventJsonLd(this.#lang()));
  }

  ngOnDestroy(): void {
    this.#meta.removeJsonLd(this.#jsonLdId);
  }

  /** One SportsEvent per age group for the first training, until that day has passed. */
  #updateEventJsonLd(lang: 'de' | 'en'): void {
    const { firstTrainingDate: date, winter } = YOUTH;
    if (!date || !winter || !this.firstTrainingAhead) {
      this.#meta.removeJsonLd(this.#jsonLdId);
      return;
    }

    const offset = berlinOffset(date);
    const pagePath = lang === 'en' ? '/en/jugend' : '/jugend';
    const location = {
      '@type': 'Place',
      name: winter.place.name,
      address: {
        '@type': 'PostalAddress',
        streetAddress: winter.place.street,
        postalCode: winter.place.postalCode,
        addressLocality: winter.place.city,
        addressCountry: 'DE',
      },
    };

    this.#meta.setJsonLd(this.#jsonLdId, {
      '@context': 'https://schema.org',
      '@graph': winter.groups.map(time => ({
        '@type': 'SportsEvent',
        name: lang === 'en'
          ? `First youth flag football training (${time.group}) – Nürnberg Renegades`
          : `Erstes Flag-Football-Jugendtraining (${time.group}) – Nürnberg Renegades`,
        sport: 'Flag Football',
        startDate: `${date}T${time.start}:00${offset}`,
        endDate: `${date}T${time.end}:00${offset}`,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        url: `${SITE}${pagePath}`,
        location,
        organizer: {
          '@type': 'SportsOrganization',
          name: 'Nürnberg Renegades e.V.',
          url: SITE,
        },
        // Only claimed once the club has said trial trainings are free (question 6).
        ...(YOUTH.freeTrainings ? { isAccessibleForFree: true } : {}),
      })),
    });
  }
}

function seasonView(season: YouthSeason, titleKey: string, note: string | null, lang: 'de' | 'en'): SeasonView {
  const place = formatYouthPlace(season.place);
  return {
    titleKey,
    note,
    days: capitalize(season.days[lang]),
    place,
    // A plain link, not an embedded map: it sets no cookies until the visitor follows it.
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`,
    groups: season.groups.map(time => ({ group: time.group, time: formatGroupTime(time, lang) })),
  };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The UTC offset in Nürnberg on that day, e.g. "+01:00" in winter. */
function berlinOffset(date: string): string {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Berlin', timeZoneName: 'shortOffset' })
    .formatToParts(new Date(`${date}T12:00:00Z`))
    .find(part => part.type === 'timeZoneName')?.value ?? 'GMT+1';
  const match = name.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!match) return '+01:00';
  return `${match[1]}${match[2].padStart(2, '0')}:${match[3] ?? '00'}`;
}
