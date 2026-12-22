import { escapeHtml, escapeMultiline, type FormValue } from '../_shared/html.ts';

/** As the youth registration form sends it. Optional fields arrive as null. */
export interface YouthInterestRequest {
  parentName: string;
  email: string;
  /** Required: the emergency contact. */
  phone: string;
  childFirstName: string;
  childBirthYear: number;
  experience: FormValue;
  message: FormValue;
  /** The parent agrees to the child taking part in trial training. */
  trialConsent: boolean;
  privacyAccepted: boolean;
}

/** Same lower bound as the form (YOUTH_MIN_BIRTH_YEAR). */
const MIN_BIRTH_YEAR = 2005;
const MAX_SHORT_TEXT = 200;
const MAX_LONG_TEXT = 5000;
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function isText(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}

function isOptionalText(value: unknown, max: number): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.length <= max);
}

/**
 * Returns what is wrong with a request, or null if it can be sent. The form checks the same
 * things, but anyone with the public anon key can call the function directly.
 */
export function validateYouthInterest(
  request: Partial<YouthInterestRequest> | null | undefined,
  currentYear = new Date().getFullYear(),
): string | null {
  if (!request || typeof request !== 'object') return 'Missing request';
  if (!isText(request.parentName, MAX_SHORT_TEXT)) return 'Invalid parent name';
  if (!isText(request.email, MAX_SHORT_TEXT) || !EMAIL_PATTERN.test(request.email.trim())) {
    return 'Invalid email';
  }
  if (!isText(request.phone, MAX_SHORT_TEXT)) return 'Invalid phone';
  if (!isText(request.childFirstName, MAX_SHORT_TEXT)) return 'Invalid child first name';

  const year = Number(request.childBirthYear);
  if (!Number.isInteger(year) || year < MIN_BIRTH_YEAR || year > currentYear) {
    return 'Invalid birth year';
  }

  if (!isOptionalText(request.experience, MAX_LONG_TEXT)) return 'Invalid experience';
  if (!isOptionalText(request.message, MAX_LONG_TEXT)) return 'Invalid message';
  if (request.trialConsent !== true) return 'Trial training consent missing';
  if (request.privacyAccepted !== true) return 'Privacy policy not accepted';
  return null;
}

export function youthInterestEmailHtml(request: YouthInterestRequest): string {
  return `
    <h2>Neue Anmeldung zum Jugend-Probetraining</h2>
    <p><strong>Elternteil:</strong> ${escapeHtml(request.parentName)} (${escapeHtml(request.email)})</p>
    <p><strong>Telefon (Notfallkontakt):</strong> ${escapeHtml(request.phone)}</p>
    <p><strong>Kind (Vorname):</strong> ${escapeHtml(request.childFirstName)}</p>
    <p><strong>Geburtsjahr:</strong> ${escapeHtml(request.childBirthYear)}</p>
    <p><strong>Sportliche Vorerfahrung:</strong> ${escapeHtml(request.experience)}</p>
    <p><strong>Nachricht:</strong></p>
    <p>${escapeMultiline(request.message)}</p>
    <p><em>Einverständnis zum Probetraining und Datenschutzerklärung bestätigt. Eine Antwort auf diese E-Mail geht direkt an das Elternteil.</em></p>
  `;
}
