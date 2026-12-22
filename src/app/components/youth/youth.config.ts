/**
 * Facts about the youth teams, as the Abteilungsleiter answered them on 2026-12-22. A value
 * left null stays off the site; everything that depends on it appears once it is set:
 *
 * - on /jugend: the training facts, the "Training" section, the "Gut zu wissen" list and the
 *   SportsEvent JSON-LD for the first training (only until that day has passed);
 * - the youth card in the home page's news section and the youth block on /training, both
 *   only once `youthTrainingAnnounced()` is true (first date and winter training known).
 *
 * The numbers in the comments are the questions sent to the Abteilungsleiter.
 */

/** A text in both site languages. */
export interface Localized {
  de: string;
  en: string;
}

export interface YouthTrainingPlace {
  name: string;
  street: string;
  postalCode: string;
  city: string;
}

/** One age group's training time, 'HH:MM' (24h). */
export interface YouthGroupTime {
  group: string;
  start: string;
  end: string;
}

/** Where and when all groups train in one part of the year. */
export interface YouthSeason {
  /** The training days as they read in a sentence, e.g. { de: 'freitags', en: 'Fridays' }. */
  days: Localized;
  place: YouthTrainingPlace;
  groups: YouthGroupTime[];
}

export interface YouthConfig {
  /** (2) First training, as 'YYYY-MM-DD'. All groups start that day. */
  firstTrainingDate: string | null;
  /** (3) Training from January: indoors. */
  winter: YouthSeason | null;
  /** (4) Outdoor training in spring and summer, and from when. */
  outdoor: (YouthSeason & { from: Localized }) | null;
  /** (5) true: children are registered before their first training; false: they can just come. */
  registrationRequired: boolean | null;
  /** (6) Free trial trainings before the membership application. */
  freeTrainings: number | null;
  /** (7) The club confirmed the list in `youth.info.bring`. */
  bringListConfirmed: boolean;
  /** (8) What parents need to know about staying, drop-off and pick-up. */
  parentsNote: Localized | null;
  /** (10) All youth coaches have an erweitertes Führungszeugnis. */
  coachesCertified: boolean;
  /** (10) Link to the club's Schutzkonzept, if there is one to publish. */
  childProtectionUrl: string | null;
  /** (17) League or tournaments the youth teams play in. */
  competition: Localized | null;
}

export const YOUTH: YouthConfig = {
  // A Friday, after the Bavarian Christmas holidays.
  firstTrainingDate: '2027-01-15',
  winter: {
    days: { de: 'freitags', en: 'Fridays' },
    place: { name: 'Max-Morlock-Stadion', street: 'Max-Morlock-Platz 1', postalCode: '90471', city: 'Nürnberg' },
    groups: [
      { group: 'U13', start: '18:00', end: '19:30' },
      { group: 'U16', start: '19:30', end: '21:00' },
    ],
  },
  outdoor: {
    from: { de: 'Voraussichtlich ab April, nach den Osterferien', en: 'Probably from April, after the Easter holidays' },
    days: { de: 'montags und freitags', en: 'Mondays and Fridays' },
    place: {
      name: 'DJK Berufsfeuerwehr Franken Concordia Nürnberg',
      street: 'Hofer Straße 30',
      postalCode: '90411',
      city: 'Nürnberg',
    },
    groups: [
      { group: 'U13', start: '17:30', end: '19:00' },
      { group: 'U16', start: '19:00', end: '20:30' },
    ],
  },
  registrationRequired: true,
  freeTrainings: 3,
  bringListConfirmed: true,
  parentsNote: {
    de: 'Ob du beim Training bleibst, entscheidest du. Bei der U13 sind die Eltern meist dabei, Jugendliche aus der U16 kommen auch allein. Angemeldet wird aber jedes Kind vorher von dir über das Formular unten.',
    en: 'Whether you stay during training is up to you. U13 parents usually do; U16 players also come on their own. Either way, you register your child with the form below first.',
  },
  // The Abteilungsleiter wants the erweitertes Führungszeugnis to stay mandatory, as it was
  // at the RAMS; set this once every youth coach has actually handed one in.
  coachesCertified: false,
  // The Vorstand is still looking into a Schutzkonzept.
  childProtectionUrl: null,
  competition: {
    de: 'Geplant ist, dass U13 und U16 in der Bayerischen Meisterschaft mitspielen, in der Hallen- und in der Feldsaison.',
    en: 'The U13 and U16 teams are expected to play in the Bavarian championship, in both the indoor and the outdoor season.',
  },
};

/** True once the first date and the winter training are known: the site then announces it. */
export function youthTrainingAnnounced(config: YouthConfig = YOUTH): boolean {
  return Boolean(config.firstTrainingDate && config.winter);
}

/** Today in Nürnberg, as 'YYYY-MM-DD'. */
export function berlinToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(now);
}

/** The first training date, written out, e.g. "Freitag, 15. Januar 2027". */
export function formatYouthDate(date: string, lang: 'de' | 'en', withWeekday = true): string {
  // Noon UTC, so the day cannot shift with the server's or visitor's time zone.
  return new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', {
    ...(withWeekday ? { weekday: 'long' as const } : {}),
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Berlin',
  }).format(new Date(`${date}T12:00:00Z`));
}

/** One line for the place, e.g. "Max-Morlock-Stadion, Max-Morlock-Platz 1, 90471 Nürnberg". */
export function formatYouthPlace(place: YouthTrainingPlace): string {
  return `${place.name}, ${place.street}, ${place.postalCode} ${place.city}`;
}

/** A group's time, e.g. "18:00–19:30 Uhr" or "18:00–19:30". */
export function formatGroupTime(time: YouthGroupTime, lang: 'de' | 'en'): string {
  return `${time.start}–${time.end}${lang === 'de' ? ' Uhr' : ''}`;
}

/** Days and every group's time, e.g. "freitags, U13 18:00–19:30 Uhr, U16 19:30–21:00 Uhr". */
export function formatSeasonSchedule(season: YouthSeason, lang: 'de' | 'en'): string {
  const groups = season.groups.map(time => `${time.group} ${formatGroupTime(time, lang)}`).join(', ');
  return `${season.days[lang]}, ${groups}`;
}

/**
 * Date, winter slot and place of the first training as display text, or null while any of
 * them is still open. The home page's news card and the training page's youth block show only then.
 */
export function youthAnnouncement(
  lang: 'de' | 'en',
  config: YouthConfig = YOUTH,
): { date: string; schedule: string; place: string } | null {
  if (!config.firstTrainingDate || !config.winter) return null;
  return {
    date: formatYouthDate(config.firstTrainingDate, lang),
    schedule: formatSeasonSchedule(config.winter, lang),
    place: formatYouthPlace(config.winter.place),
  };
}
