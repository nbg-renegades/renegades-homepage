import { assert, assertEquals, assertStringIncludes } from 'https://deno.land/std@0.224.0/assert/mod.ts';

import { validateYouthInterest, youthInterestEmailHtml, type YouthInterestRequest } from './email.ts';

const request: YouthInterestRequest = {
  parentName: 'Erika Muster',
  email: 'erika@example.com',
  phone: '0911 123456',
  childFirstName: 'Lena',
  childBirthYear: 2014,
  experience: 'Fußball',
  message: 'Hallo,\nwann geht es los?',
  trialConsent: true,
  privacyAccepted: true,
};

Deno.test('a complete request is valid', () => {
  assertEquals(validateYouthInterest(request, 2026), null);
});

Deno.test('optional fields may be null', () => {
  assertEquals(
    validateYouthInterest({ ...request, experience: null, message: null }, 2026),
    null,
  );
});

Deno.test('the required fields are checked on the server too', () => {
  assertEquals(validateYouthInterest(null, 2026), 'Missing request');
  assertEquals(validateYouthInterest({ ...request, parentName: '  ' }, 2026), 'Invalid parent name');
  assertEquals(validateYouthInterest({ ...request, email: 'not-an-email' }, 2026), 'Invalid email');
  assertEquals(validateYouthInterest({ ...request, childFirstName: '' }, 2026), 'Invalid child first name');
});

Deno.test('the phone is required: it is the emergency contact', () => {
  for (const phone of ['', '  ', null, undefined]) {
    assertEquals(
      validateYouthInterest({ ...request, phone: phone as unknown as string }, 2026),
      'Invalid phone',
      String(phone),
    );
  }
});

Deno.test('the birth year must be a plausible whole year', () => {
  for (const childBirthYear of [2004, 2027, 2014.5, Number.NaN]) {
    assertEquals(
      validateYouthInterest({ ...request, childBirthYear }, 2026),
      'Invalid birth year',
      String(childBirthYear),
    );
  }
  assertEquals(validateYouthInterest({ ...request, childBirthYear: 2005 }, 2026), null);
  assertEquals(validateYouthInterest({ ...request, childBirthYear: 2026 }, 2026), null);
});

Deno.test('the parent must agree to the trial training', () => {
  assertEquals(
    validateYouthInterest({ ...request, trialConsent: false }, 2026),
    'Trial training consent missing',
  );
  const { trialConsent: _, ...withoutConsent } = request;
  assertEquals(validateYouthInterest(withoutConsent, 2026), 'Trial training consent missing');
});

Deno.test('the privacy checkbox must be ticked', () => {
  assertEquals(
    validateYouthInterest({ ...request, privacyAccepted: false }, 2026),
    'Privacy policy not accepted',
  );
});

Deno.test('overlong text is refused', () => {
  assertEquals(
    validateYouthInterest({ ...request, message: 'x'.repeat(5001) }, 2026),
    'Invalid message',
  );
});

Deno.test('form input cannot add markup to the mail', () => {
  const html = youthInterestEmailHtml({
    ...request,
    parentName: '<a href="https://evil.example">Passwort zurücksetzen</a>',
    childFirstName: '<img src=x>',
    experience: '<b>x</b>',
    message: '<script>alert(1)</script>',
  });

  for (const tag of ['<a ', '<img', '<b>', '<script']) {
    assert(!html.includes(tag), `${tag} in ${html}`);
  }
});

Deno.test('the mail carries the fields, with line breaks kept', () => {
  const html = youthInterestEmailHtml(request);
  assertStringIncludes(html, 'Erika Muster (erika@example.com)');
  assertStringIncludes(html, '<strong>Kind (Vorname):</strong> Lena</p>');
  assertStringIncludes(html, '<strong>Geburtsjahr:</strong> 2014</p>');
  assertStringIncludes(html, '<strong>Telefon (Notfallkontakt):</strong> 0911 123456</p>');
  assertStringIncludes(html, 'Einverständnis zum Probetraining');
  assertStringIncludes(html, 'Hallo,<br>wann geht es los?');
});

Deno.test('empty optional fields come out empty, not as "null"', () => {
  const html = youthInterestEmailHtml({ ...request, experience: null, message: null });
  assert(!html.includes('null'), html);
});
