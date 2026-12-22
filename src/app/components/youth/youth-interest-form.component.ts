import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../pipes/translate.pipe';
import { LocalePathPipe } from '../../pipes/locale-path.pipe';
import { RecaptchaService } from '../../services/recaptcha.service';
import { YouthService } from '../../services/youth.service';

/** Oldest birth year the form accepts. Wide on purpose: the club sorts children into U13 and U16 itself. */
export const YOUTH_MIN_BIRTH_YEAR = 2005;

/**
 * Parents register their child for youth trial training. Same flow as the tryout form
 * (reCAPTCHA, then an Edge Function that sends an email), but it asks for as little about
 * the child as possible: first name and birth year. The parent's phone is required as the
 * emergency contact, and the parent agrees to the trial training (question 5).
 */
@Component({
  selector: 'app-youth-interest-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, LocalePathPipe, RouterLink],
  templateUrl: './youth-interest-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class YouthInterestFormComponent {
  #fb = inject(FormBuilder);
  #youthService = inject(YouthService);
  protected recaptchaService = inject(RecaptchaService);

  /** Whether the first training's date and place are public yet; picks the thank-you text. */
  readonly announced = input(false);

  readonly minBirthYear = YOUTH_MIN_BIRTH_YEAR;
  readonly maxBirthYear = new Date().getFullYear();

  form = this.#fb.group({
    parentName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.required],
    childFirstName: ['', Validators.required],
    childBirthYear: [
      null as number | null,
      [Validators.required, Validators.min(this.minBirthYear), Validators.max(this.maxBirthYear)]
    ],
    experience: [''],
    message: [''],
    trialConsent: [false, Validators.requiredTrue],
    privacyAccepted: [false, Validators.requiredTrue],
  });

  isSubmitting = signal(false);
  submitSuccess = signal(false);
  submitError = signal(false);
  /** Set when a submit is refused because a required field is missing or invalid. */
  showInvalid = signal(false);

  async onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.showInvalid.set(true);
      return;
    }
    this.showInvalid.set(false);

    this.isSubmitting.set(true);
    this.submitSuccess.set(false);
    this.submitError.set(false);

    try {
      const value = this.form.getRawValue();
      const recaptchaToken = await this.recaptchaService.executeRecaptcha('youth_interest_form');
      await this.#youthService.submitInterest({
        parentName: value.parentName ?? '',
        email: value.email ?? '',
        phone: value.phone ?? '',
        childFirstName: value.childFirstName ?? '',
        childBirthYear: Number(value.childBirthYear),
        experience: value.experience || null,
        message: value.message || null,
        trialConsent: value.trialConsent === true,
        privacyAccepted: value.privacyAccepted === true,
        recaptchaToken,
      });
      this.submitSuccess.set(true);
      this.form.reset({ trialConsent: false, privacyAccepted: false });
    } catch (error) {
      console.error('Error submitting youth interest form:', error);
      this.submitError.set(true);
    } finally {
      this.isSubmitting.set(false);
    }
  }

  /** True once a field was left or the form was submitted, and the field is invalid. */
  showError(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }
}
