import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService, Job } from '../api.service';

@Component({
  standalone: true,
  imports: [
    RouterLink, MatCardModule, MatTableModule, MatPaginatorModule,
    MatButtonToggleModule, MatChipsModule, MatIconModule,
    MatCheckboxModule, MatButtonModule, MatProgressBarModule, DatePipe
  ],
  styles: [`
    .jobs-card-content { padding: 20px !important; }
    .page-header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 14px; }
    .page-title { margin: 0; font-size: 20px; font-weight: 600; color: var(--jp-text, #0f172a); letter-spacing: -0.01em; }
    .page-count { font-size: 13px; color: var(--jp-muted, #64748b); font-weight: 500; }
    .header-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .subtitle { margin: 0 0 16px; line-height: 1.5; }
    .table-wrap { border: 1px solid var(--jp-border, #e2e8f0); border-radius: 12px; overflow-x: auto; overflow-y: hidden; -webkit-overflow-scrolling: touch; }
    .jobs-table { width: 100%; min-width: 820px; }
    .jobs-table .mat-mdc-header-cell { padding: 12px 14px !important; }
    .jobs-table .mat-mdc-cell { padding: 14px !important; }
    .title-cell { max-width: 380px; }
    .job-title-link { font-weight: 600; line-height: 1.4; display: inline; }
    .skill-badges { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
    .badge { font-size: 11px; padding: 2px 8px; border-radius: 999px; font-weight: 500; line-height: 1.4; }
    .badge-hit { background: rgba(16, 185, 129, 0.16); color: #10b981; }
    .badge-miss { background: rgba(245, 158, 11, 0.16); color: #f59e0b; }
    .company-cell { font-weight: 500; white-space: nowrap; }
    .company-wrap { display: inline-flex; align-items: center; gap: 4px; }
    .fav-btn { width: 28px !important; height: 28px !important; min-width: 28px !important; padding: 0 !important; display: inline-flex !important; align-items: center; justify-content: center; flex-shrink: 0; }
    .fav-btn mat-icon { font-size: 18px; width: 18px; height: 18px; line-height: 18px; }
    .loc-cell { max-width: 180px; color: var(--jp-text-secondary, #475569); }
    .exp-cell { white-space: nowrap; color: var(--jp-text-secondary, #475569); }
    .score-pair { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; white-space: nowrap; }
    .score-row { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--jp-muted, #64748b); }
    .ats-pill { padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600; background: rgba(16, 185, 129, 0.16); color: #10b981; }
    .ats-pill-mid { background: rgba(99, 102, 241, 0.18); color: #818cf8; }
    .ats-pill-low { background: rgba(245, 158, 11, 0.16); color: #f59e0b; }
    .age-cell { white-space: nowrap; font-size: 12.5px; color: var(--jp-muted, #64748b); }
    .actions-cell { display: flex; align-items: center; gap: 4px; white-space: nowrap; }
    .apply-btn { margin-left: 4px; height: 34px; line-height: 34px; }
    .fav-active { background: var(--jp-primary-soft, #e0e7ff) !important; color: var(--jp-primary-soft-text, #312e81) !important; border-color: var(--jp-primary, #6366f1) !important; }
    .new-pill { display: inline-block; font-size: 10px; font-weight: 700; letter-spacing: 0.05em; padding: 2px 7px; border-radius: 999px; background: rgba(14, 165, 233, 0.18); color: #38bdf8; margin-right: 6px; vertical-align: middle; }
    .empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 48px 20px; border: 1px dashed var(--jp-border-strong, #cbd5e1); border-radius: 14px; background: var(--jp-surface-subtle, #f8fafc); margin: 12px 0; }
    .empty-icon-wrap { width: 68px; height: 68px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--jp-primary-soft, #e0e7ff); color: var(--jp-primary, #6366f1); margin-bottom: 16px; animation: jpFloat 2.8s ease-in-out infinite; }
    .empty-icon-wrap mat-icon { font-size: 32px; width: 32px; height: 32px; }
    @keyframes jpFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
    .empty-title { margin: 0 0 6px; font-size: 17px; font-weight: 600; color: var(--jp-text, #0f172a); }
    .empty-desc { margin: 0 0 18px; max-width: 420px; font-size: 13.5px; color: var(--jp-muted, #64748b); line-height: 1.55; }
    .loading-wrap { padding: 28px 16px; text-align: center; color: var(--jp-muted, #64748b); font-size: 13px; }
    @media (max-width: 768px) {
      .jobs-card-content { padding: 14px !important; }
      .page-title { font-size: 18px; }
      .header-bar { gap: 10px; }
      .empty-state { padding: 36px 16px; }
    }
  `],
  template: `
  <div class="page">
    <mat-card>
      <mat-card-content class="jobs-card-content">
        <div class="page-header">
          <h2 class="page-title">{{ pageTitle() }}</h2>
          <span class="page-count">{{ total() }} {{ total() === 1 ? 'job' : 'jobs' }}</span>
        </div>

        <div class="header-bar">
          <mat-button-toggle-group [value]="filter" (change)="setFilter($event.value)">
            <mat-button-toggle value="all">All</mat-button-toggle>
            <mat-button-toggle value="matched">Matched</mat-button-toggle>
            <mat-button-toggle value="unmatched">Below threshold</mat-button-toggle>
            <mat-button-toggle value="service-mnc">Matched India MNCs</mat-button-toggle>
          </mat-button-toggle-group>
          <div style="display:flex;gap:8px;flex-wrap:wrap"></div>
        </div>

        <p class="muted subtitle">{{ subtitle() }}</p>

        @if (loading()) {
          <mat-progress-bar mode="indeterminate" style="margin-bottom: 12px;" />
          <div class="loading-wrap">Loading {{ newTodayTab ? "today's new jobs" : 'jobs' }}…</div>
        } @else if (rows().length) {
          <div class="table-wrap">
            <table mat-table [dataSource]="rows()" class="jobs-table">
              <ng-container matColumnDef="applied">
                <th mat-header-cell *matHeaderCellDef>Applied</th>
                <td mat-cell *matCellDef="let j"><mat-checkbox [checked]="j.applied" (change)="toggle(j, $event.checked)" /></td>
              </ng-container>
              <ng-container matColumnDef="company">
                <th mat-header-cell *matHeaderCellDef>Company</th>
                <td mat-cell *matCellDef="let j" class="company-cell">{{ j.company.name }}</td>
              </ng-container>
              <ng-container matColumnDef="title">
                <th mat-header-cell *matHeaderCellDef>Title &amp; Match Insights</th>
                <td mat-cell *matCellDef="let j" class="title-cell">
                  @if (newTodayTab && isNew(j)) { <span class="new-pill">NEW</span> }
                  <a class="job-title-link" [href]="j.url" target="_blank" rel="noopener">{{ j.title }}</a>
                  @if (j.matchedSkills?.length || j.missingSkills?.length) {
                    <div class="skill-badges">
                      @for (s of (j.matchedSkills ?? []).slice(0, 4); track s) {
                        <span class="badge badge-hit" title="Matched skill from your profile">&#10003; {{ s }}</span>
                      }
                      @for (m of (j.missingSkills ?? []).slice(0, 3); track m) {
                        <span class="badge badge-miss" title="Resume tip: consider adding if you have this skill">+ {{ m }}</span>
                      }
                    </div>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="location">
                <th mat-header-cell *matHeaderCellDef>Location</th>
                <td mat-cell *matCellDef="let j" class="loc-cell">{{ j.location || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="experience">
                <th mat-header-cell *matHeaderCellDef>Experience</th>
                <td mat-cell *matCellDef="let j" class="exp-cell">{{ j.experienceText || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="score">
                <th mat-header-cell *matHeaderCellDef>Profile vs Resume</th>
                <td mat-cell *matCellDef="let j">
                  <div class="score-pair">
                    <div class="score-row">
                      <span>Profile:</span>
                      <mat-chip [highlighted]="j.matched">{{ j.matchScore }}%</mat-chip>
                    </div>
                    <div class="score-row">
                      <span>Resume:</span>
                      @if (j.resumeAtsScore != null) {
                        <span class="ats-pill" [class.ats-pill-mid]="j.resumeAtsScore >= 50 && j.resumeAtsScore < 75" [class.ats-pill-low]="j.resumeAtsScore < 50">
                          {{ j.resumeAtsScore }}%
                        </span>
                      } @else {
                        <span title="Upload resume in Resume & ATS tab">—</span>
                      }
                    </div>
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="found">
                <th mat-header-cell *matHeaderCellDef>Age</th>
                <td mat-cell *matCellDef="let j" class="age-cell" [title]="(j.postedAt || j.discoveredAt) | date:'medium'">{{ age(j) }}</td>
              </ng-container>
              <ng-container matColumnDef="apply">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let j">
                  <div class="actions-cell">
                    <button mat-icon-button (click)="toggleSaved(j)" [title]="j.saved ? 'Remove bookmark' : 'Save for later'">
                      <mat-icon [style.color]="j.saved ? '#6366f1' : ''">{{ j.saved ? 'bookmark' : 'bookmark_border' }}</mat-icon>
                    </button>
                    <a mat-icon-button [href]="referralUrl(j)" target="_blank" rel="noopener" title="Find people at this company on LinkedIn for referral">
                      <mat-icon>group</mat-icon>
                    </a>
                    <a mat-stroked-button class="apply-btn" [href]="j.url" target="_blank" rel="noopener">Apply</a>
                  </div>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="cols"></tr>
              <tr mat-row *matRowDef="let r; columns: cols"></tr>
            </table>
          </div>
          <mat-paginator [length]="total()" [pageSize]="size" [pageIndex]="page" [pageSizeOptions]="[10,25,50,100]" (page)="onPage($event)" />
        } @else {
          <div class="empty-state">
            <div class="empty-icon-wrap">
              <mat-icon>{{ emptyIcon() }}</mat-icon>
            </div>
            <h3 class="empty-title">{{ emptyTitle() }}</h3>
            <p class="empty-desc">{{ emptyDesc() }}</p>
            @if (showHidden) {
              <button mat-flat-button color="primary" (click)="toggleShowHidden()">Back to visible jobs</button>
            } @else if (newTodayTab || savedTab) {
              <a mat-flat-button color="primary" routerLink="/jobs">Browse all jobs</a>
            } @else if (filter !== 'all') {
              <button mat-flat-button color="primary" (click)="setFilter('all')">Show all recent jobs</button>
            }
          </div>
        }
      </mat-card-content>
    </mat-card>
  </div>`
})
export class JobsComponent implements OnInit {
  private api = inject(ApiService);
  private bar = inject(MatSnackBar);
  private route = inject(ActivatedRoute);

  rows = signal<Job[]>([]);
  total = signal(0);
  loading = signal(true);
  cols = ['applied', 'company', 'title', 'location', 'experience', 'score', 'found', 'apply'];
  appliedTab = this.route.snapshot.data['applied'] === true;
  savedTab = this.route.snapshot.data['saved'] === true;
  newTodayTab = this.route.snapshot.data['newToday'] === true;
  favoriteOnly = false;
  showHidden = false;
  filter = this.appliedTab || this.savedTab ? 'all' : 'matched';
  page = 0;
  size = 25;

  ngOnInit() { this.load(); }

  pageTitle(): string {
    if (this.showHidden) return 'Hidden Jobs';
    if (this.newTodayTab) return 'New Today (Last 24 Hours)';
    if (this.savedTab) return 'Saved Jobs';
    if (this.appliedTab) return 'Applied Jobs';
    return 'Jobs';
  }

  emptyIcon(): string {
    if (this.showHidden) return 'visibility_off';
    if (this.newTodayTab) return 'schedule';
    if (this.savedTab) return 'bookmark_border';
    if (this.appliedTab) return 'task_alt';
    return 'work_outline';
  }

  emptyTitle(): string {
    if (this.showHidden) return 'No hidden jobs';
    if (this.newTodayTab) return 'No new jobs found today';
    if (this.savedTab) return 'No saved jobs yet';
    if (this.appliedTab) return 'No applied jobs yet';
    return 'No matching jobs found';
  }

  emptyDesc(): string {
    if (this.showHidden) return 'You haven\'t hidden any jobs yet. Click the eye-off icon on any job to keep your list clean — hidden jobs will appear here so you can restore them anytime.';
    if (this.newTodayTab) return 'No new openings were posted or discovered in the last 24 hours for this filter. Check back after the next scheduler sync or browse all recent jobs.';
    if (this.savedTab) return 'Click the bookmark icon on any job to save it here for applying later.';
    if (this.appliedTab) return 'Tick the Applied checkbox on any job once you apply to track it here.';
    if (this.favoriteOnly) return 'None of your starred favorite companies have matching jobs for this filter yet.';
    return 'Try switching to "All" or adjusting your profile skills, locations, or minimum match score.';
  }

  isNew(j: Job): boolean {
    const t = new Date(j.postedAt ?? j.discoveredAt).getTime();
    return Date.now() - t <= 24 * 60 * 60 * 1000;
  }

  subtitle(): string {
    if (this.showHidden) return 'Jobs you previously hid for this category. Click the green eye icon to restore a job back to your main list.';
    if (this.newTodayTab) return 'New jobs discovered or posted in the last 24 hours. Favorite companies appear first.';
    if (this.savedTab) return 'Your bookmarked jobs saved for later.';
    if (this.filter === 'service-mnc') return 'Matched jobs from India-headquartered MNCs.';
    if (this.filter === 'matched') return 'Matched jobs with skill insights (green = matched, amber = resume tips to add if you know them). Favorite companies appear first.';
    return 'Showing recent jobs within your saved freshness window. Hidden jobs are excluded.';
  }

  setFilter(f: string) { this.filter = f; this.page = 0; this.load(); }
  toggleFavOnly() { this.favoriteOnly = !this.favoriteOnly; this.page = 0; this.load(); }
  toggleShowHidden() { this.showHidden = !this.showHidden; this.page = 0; this.load(); }
  toggleCompanyFavorite(j: Job) {
    const id = j.company.id;
    if (!id) return;
    const next = !j.company.favorite;
    this.api.setCompanyFavorite(id, next).subscribe({
      next: () => {
        this.rows.update(list => list.map(row => row.company.id === id ? { ...row, company: { ...row.company, favorite: next } } : row));
        this.bar.open(next ? `${j.company.name} starred as favorite` : `${j.company.name} removed from favorites`, undefined, { duration: 2000 });
      },
      error: (err) => this.bar.open(err?.error?.error || 'Could not update favorite — restart backend', 'OK', { duration: 4000 })
    });
  }
  onPage(e: PageEvent) { this.page = e.pageIndex; this.size = e.pageSize; this.load(); }
  toggle(j: Job, checked: boolean) { this.api.setApplied(j.id, checked).subscribe(() => this.load()); }

  toggleSaved(j: Job) {
    const next = !j.saved;
    this.api.setSaved(j.id, next).subscribe({
      next: () => {
        j.saved = next;
        this.bar.open(next ? 'Saved to Saved Jobs' : 'Removed from Saved Jobs', undefined, { duration: 2000 });
        if (this.savedTab && !next) this.load();
      },
      error: (err) => this.bar.open(err?.error?.error || 'Could not save job — restart backend to enable Save/Bookmark', 'OK', { duration: 4000 })
    });
  }

  hide(j: Job) {
    this.api.setHidden(j.id, true).subscribe({
      next: () => {
        const ref = this.bar.open('Job hidden', 'Undo', { duration: 4000 });
        ref.onAction().subscribe(() => this.api.setHidden(j.id, false).subscribe(() => this.load()));
        this.load();
      },
      error: (err) => this.bar.open(err?.error?.error || 'Could not hide job — restart backend', 'OK', { duration: 4000 })
    });
  }

  unhide(j: Job) {
    this.api.setHidden(j.id, false).subscribe({
      next: () => {
        this.bar.open('Job restored', undefined, { duration: 2000 });
        this.load();
      },
      error: (err) => this.bar.open(err?.error?.error || 'Could not unhide job — restart backend', 'OK', { duration: 4000 })
    });
  }

  referralUrl(j: Job): string {
    const q = encodeURIComponent(`${j.company.name} software engineer India`);
    return `https://www.linkedin.com/search/results/people/?keywords=${q}&geoUrn=%5B%22102713980%22%5D`;
  }

  age(j: Job): string {
    const d = Math.floor((Date.now() - new Date(j.postedAt ?? j.discoveredAt).getTime()) / 86400000);
    const when = d <= 0 ? 'today' : d === 1 ? '1 day ago' : `${d} days ago`;
    return (j.postedAt ? 'Posted ' : 'Found ') + when;
  }

  load() {
    this.loading.set(true);
    const serviceMnc = this.filter === 'service-mnc';
    const m = serviceMnc || this.filter === 'all' ? null : this.filter === 'matched';
    this.api.jobs(m, this.appliedTab, this.page, this.size, serviceMnc, {
      saved: this.savedTab ? true : undefined,
      newToday: this.newTodayTab,
      favoriteOnly: this.favoriteOnly,
      hiddenOnly: this.showHidden
    }).subscribe({
      next: p => {
        this.rows.set(p.content);
        this.total.set(p.totalElements);
        this.loading.set(false);
      },
      error: () => {
        this.rows.set([]);
        this.total.set(0);
        this.loading.set(false);
      }
    });
  }
}
