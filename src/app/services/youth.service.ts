import { inject, Service } from '@angular/core';
import { SupabaseService } from './supabase.service';

/**
 * A parent's interest in the youth team. Only the child's first name and birth year are
 * asked for, and nothing is stored: the function turns this into an email to the club.
 */
export interface YouthInterestRequest {
  parentName: string;
  email: string;
  phone: string | null;
  childFirstName: string;
  childBirthYear: number;
  experience: string | null;
  message: string | null;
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
