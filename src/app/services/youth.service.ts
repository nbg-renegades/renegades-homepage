import { inject, Service } from '@angular/core';
import { SupabaseService } from './supabase.service';

/**
 * A parent registers their child for youth trial training. Only the child's first name and
 * birth year are asked for; the parent's phone is the emergency contact. Nothing is stored:
 * the function turns this into an email to the club.
 */
export interface YouthInterestRequest {
  parentName: string;
  email: string;
  phone: string;
  childFirstName: string;
  childBirthYear: number;
  experience: string | null;
  message: string | null;
  /** The parent agrees to the child taking part in trial training. */
  trialConsent: boolean;
  privacyAccepted: boolean;
  recaptchaToken: string;
}

@Service()
export class YouthService {
  #supabaseService = inject(SupabaseService);

  async submitInterest(request: YouthInterestRequest) {
    const supabase = await this.#supabaseService.getClient();
    const { error } = await supabase.functions.invoke('send-youth-interest', {
      body: { request }
    });

    if (error) {
      console.error('Error sending youth interest email:', error);
      throw error;
    }
  }
}
