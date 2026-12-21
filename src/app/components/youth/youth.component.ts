import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../pipes/translate.pipe';
import { LocalePathPipe } from '../../pipes/locale-path.pipe';
import { MetaService } from '../../services/meta.service';
import { YouthInterestFormComponent } from './youth-interest-form.component';

/**
 * The youth team's page (/jugend). The team starts in January 2027; until date and place are
 * settled, the page collects parents' interest.
 */
@Component({
  selector: 'app-youth',
  standalone: true,
  imports: [TranslatePipe, LocalePathPipe, RouterLink, YouthInterestFormComponent],
  templateUrl: './youth.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class YouthComponent {
  #meta = inject(MetaService);

  readonly facts = ['who', 'start', 'training', 'cost'];
  readonly steps = ['interest', 'contact', 'first_training'];

  constructor() {
    this.#meta.updateMeta({
      titleKey: 'meta.youth.title',
      descriptionKey: 'meta.youth.description',
      path: '/jugend'
    });
  }
}
