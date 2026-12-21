import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../pipes/translate.pipe';
import { LocalePathPipe } from '../../pipes/locale-path.pipe';
import { TeamService } from '../../services/team.service';
import { MetaService } from '../../services/meta.service';
import { ResponsiveImageComponent } from '../responsive-image/responsive-image.component';

/**
 * The adult teams' page (/senioren, formerly /team). It shows the teams and a names-only
 * squad list: the site is moving away from portraits of individual people as the club grows.
 */
@Component({
  selector: 'app-team',
  standalone: true,
  imports: [TranslatePipe, LocalePathPipe, RouterLink, ResponsiveImageComponent],
  templateUrl: './team.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TeamComponent implements OnInit {
  #teamService = inject(TeamService);
  #meta = inject(MetaService);
  players = this.#teamService.players;
  error = signal(false);
  loading = signal(true);

  /** `key` picks the team's text from the home page's teams section, `slug` its results page. */
  readonly teams = [
    { key: 'first', slug: '1-mannschaft' },
    { key: 'second', slug: '2-mannschaft' },
  ];

  ngOnInit() {
    this.#meta.updateMeta({
      titleKey: 'meta.team.title',
      descriptionKey: 'meta.team.description',
      path: '/senioren',
      image: 'https://www.nuernberg-renegades.de/assets/images/team-huddle.jpg',
      imageAlt: 'Nürnberg Renegades team huddle'
    });
    void this.load();
  }

  async load() {
    this.loading.set(true);
    this.error.set(false);
    try {
      await this.#teamService.loadTeamMembers();
    } catch (err) {
      console.error('Error loading team members:', err);
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
