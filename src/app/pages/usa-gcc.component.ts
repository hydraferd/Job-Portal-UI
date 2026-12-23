import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService, CategorySummary, Job } from '../api.service';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    MatCardModule,
    MatTableModule,
    MatPaginatorModule,
    MatButtonToggleModule,
    MatChipsModule,
    MatIconModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    DatePipe
  ],
  styles: [`
    .gcc-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 14px; }
    .gcc-title { margin: 0; font-size: 20px; font-weight: 600; }
    .gcc-stats { display: flex; flex-wrap: wrap; gap: 8px; }
    .stat-chip { cursor: pointer; user-select: none; }
    .filters-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; align-items: center; margin-bottom: 14px; }
    .filters-top { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .filter-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .job-title-link { font-weight: 600; }
    .skill-badges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
    .badge { font-size: 11px; padding: 1px 7px; border-radius: 999px; font-weight: 500; }
    .badge-hit { background: rgba(16, 185, 129, 0.16); color: #10b981; }
    .badge-miss { background: rgba(245, 158, 11, 0.16); color: #f59e0b; }
    .company-wrap { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
    .fav-btn { width: 28px !important; height: 28px !important; min-width: 28px !important; padding: 0 !important; display: inline-flex !important; align-items: center; justify-content: center; flex-shrink: 0; }
    .fav-btn mat-icon { font-size: 18px; width: 18px; height: 18px; line-height: 18px; }
    .actions-cell { display: flex; align-items: center; gap: 2px; white-space: nowrap; }
    .score-pair { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; white-space: nowrap; }
    .score-row { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--jp-muted, #64748b); }
    .ats-pill { padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600; background: rgba(16, 185, 129, 0.16); color: #10b981; }
    .ats-pill-mid { background: rgba(99, 102, 241, 0.18); color: #818cf8; }
    .ats-pill-low { background: rgba(245, 158, 11, 0.16); color: #f59e0b; }
    .fav-active { background: var(--jp-primary-soft, #e0e7ff) !important; color: var(--jp-primary-soft-text, #312e81) !important; border-color: var(--jp-primary, #6366f1) !important; }
    @media (max-width: 600px) {
      .filters-grid { grid-template-columns: 1fr; }
      .filter-actions { width: 100%; }
      .filter-actions button { flex: 1; }
    }
  `],
  template: `
  <div class="page">
    <mat-card>
      <mat-card-content>
        <div class="gcc-header">
          <div>
            <h2 class="gcc-title">{{ isGlobal ? 'Europe, Australia & India MNCs' : 'USA GCC Companies in India' }}</h2>
            <p class="muted" style="margin:4px 0 0">
              {{ isGlobal
                ? 'Verified European, Australian, UK, Asian, and India-headquartered MNCs (banks, telecom, pharma, consulting, tech).'
                : 'Verified USA-headquartered companies operating Global Capability / Engineering Centers in India.' }}
            </p>
          </div>
          @if (summary(); as s) {
            <div class="gcc-stats">
              <mat-chip class="stat-chip" (click)="resetFilters()" title="Reset filters">
                {{ s.companies.length }} Active Companies
              </mat-chip>
              <mat-chip class="stat-chip" (click)="setMatchedFilter('all')" title="Show all recent jobs">
                {{ s.totalJobs }} Recent Jobs
              </mat-chip>
              <mat-chip class="stat-chip" highlighted (click)="setMatchedFilter('matched')" title="Show only matched jobs">
                {{ s.matchedJobs }} Matched
              </mat-chip>
            </div>
          }
        </div>

        <div class="filters-top">
          <mat-button-toggle-group [value]="matchedFilter" (change)="setMatchedFilter($event.value)">
            <mat-button-toggle value="all">All ({{ summary()?.totalJobs ?? total() }})</mat-button-toggle>
            <mat-button-toggle value="matched">Matched ({{ summary()?.matchedJobs ?? 0 }})</mat-button-toggle>
          </mat-button-toggle-group>

          <div class="filter-actions">
            <button mat-stroked-button (click)="resetFilters()">Reset</button>
          </div>
        </div>

        <div class="filters-grid">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Search title, company, skill</mat-label>
            <input matInput [(ngModel)]="q" (ngModelChange)="scheduleFilter()" (keyup.enter)="applyFilters()" placeholder="e.g. Java, Databricks">
          </mat-form-field>

          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Company</mat-label>
            <mat-select [ngModel]="companyId" (ngModelChange)="companyId = $event; applyFilters()">
              <mat-option [value]="null">All Companies</mat-option>
              @for (c of summary()?.companies ?? []; track c.id) {
                <mat-option [value]="c.id">{{ c.name }} ({{ c.totalJobs }})</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Location</mat-label>
            <input matInput [(ngModel)]="location" (ngModelChange)="scheduleFilter()" (keyup.enter)="applyFilters()" placeholder="e.g. Bengaluru, Noida, Pune">
          </mat-form-field>

          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Sort by</mat-label>
            <mat-select [ngModel]="sort" (ngModelChange)="sort = $event; applyFilters()">
              <mat-option value="recent">Posted Date (Newest)</mat-option>
              <mat-option value="exp_asc">Experience (Low to High)</mat-option>
              <mat-option value="score">Match Score</mat-option>
              <mat-option value="company">Company Name</mat-option>
              <mat-option value="title">Job Title</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <div class="scroll">
          <table mat-table [dataSource]="rows()" class="full">
            <ng-container matColumnDef="applied">
              <th mat-header-cell *matHeaderCellDef>Applied</th>
              <td mat-cell *matCellDef="let j"><mat-checkbox [checked]="j.applied" (change)="toggle(j, $event.checked)" /></td>
            </ng-container>
            <ng-container matColumnDef="company">
              <th mat-header-cell *matHeaderCellDef>Company</th>
              <td mat-cell *matCellDef="let j">{{ j.company.name }}</td>
            </ng-container>
            <ng-container matColumnDef="title">
              <th mat-header-cell *matHeaderCellDef>Title &amp; Match Insights</th>
              <td mat-cell *matCellDef="let j">
                <a class="job-title-link" [href]="j.url" target="_blank" rel="noopener">{{ j.title }}</a>
                @if (j.matchedSkills?.length || j.missingSkills?.length) {
                  <div class="skill-badges">
                    @for (s of (j.matchedSkills ?? []).slice(0, 4); track s) {
                      <span class="badge badge-hit" title="Matched skill">&#10003; {{ s }}</span>
                    }
                    @for (m of (j.missingSkills ?? []).slice(0, 3); track m) {
                      <span class="badge badge-miss" title="Resume tip">+ {{ m }}</span>
                    }
                  </div>
                }
              </td>
            </ng-container>
            <ng-container matColumnDef="location">
              <th mat-header-cell *matHeaderCellDef>Location</th>
              <td mat-cell *matCellDef="let j">{{ j.location || 'India' }}</td>
            </ng-container>
            <ng-container matColumnDef="experience">
              <th mat-header-cell *matHeaderCellDef>Experience</th>
              <td mat-cell *matCellDef="let j">{{ j.experienceText || (j.minExperienceYears != null ? j.minExperienceYears + '+ yrs' : '—') }}</td>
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
            <ng-container matColumnDef="posted">
              <th mat-header-cell *matHeaderCellDef>Posted</th>
              <td mat-cell *matCellDef="let j" [title]="(j.postedAt || j.discoveredAt) | date:'medium'">{{ age(j) }}</td>
            </ng-container>
            <ng-container matColumnDef="apply">
              <th mat-header-cell *matHeaderCellDef>Actions</th>
              <td mat-cell *matCellDef="let j">
                <div class="actions-cell">
                  <button mat-icon-button (click)="toggleSaved(j)" [title]="j.saved ? 'Remove bookmark' : 'Save for later'">
                    <mat-icon [style.color]="j.saved ? '#6366f1' : ''">{{ j.saved ? 'bookmark' : 'bookmark_border' }}</mat-icon>
                  </button>
                  <a mat-icon-button [href]="referralUrl(j)" target="_blank" rel="noopener" title="Find people on LinkedIn for referral">
                    <mat-icon>group</mat-icon>
                  </a>
                  <a mat-stroked-button [href]="j.url" target="_blank" rel="noopener">Apply</a>
                </div>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols"></tr>
          </table>
        </div>

        <mat-paginator [length]="total()" [pageSize]="size" [pageIndex]="page" [pageSizeOptions]="[10,25,50,100]" (page)="onPage($event)" />
      </mat-card-content>
    </mat-card>
  </div>`
})
export class UsaGccComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private bar = inject(MatSnackBar);
  private route = inject(ActivatedRoute);
  private filterTimer?: ReturnType<typeof setTimeout>;

  isGlobal = this.route.snapshot.data['mode'] === 'global-mnc';
  rows = signal<Job[]>([]);
  total = signal(0);
  summary = signal<CategorySummary | null>(null);
  cols = ['applied', 'company', 'title', 'location', 'experience', 'score', 'posted', 'apply'];

  matchedFilter: 'all' | 'matched' = 'all';
  companyId: number | null = null;
  q = '';
  location = '';
  sort = 'recent';
  favoriteOnly = false;
  page = 0;
  size = 25;

  ngOnInit() {
    this.loadSummary();
    this.load();
  }

  ngOnDestroy() {
    if (this.filterTimer) clearTimeout(this.filterTimer);
  }

  private loadSummary() {
    const req = this.isGlobal
      ? this.api.categoriesSummary(['GLOBAL_OTHER', 'INDIA_MNC'])
      : this.api.categorySummary('USA_GCC');
    req.subscribe(s => this.summary.set(s));
  }

  scheduleFilter() {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => this.applyFilters(), 300);
  }

  setMatchedFilter(v: 'all' | 'matched') {
    this.matchedFilter = v;
    this.page = 0;
    this.load();
  }

  applyFilters() {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.page = 0;
    this.load();
  }

  resetFilters() {
    if (this.filterTimer) clearTimeout(this.filterTimer);
    this.matchedFilter = 'all';
    this.companyId = null;
    this.q = '';
    this.location = '';
    this.sort = 'recent';
    this.favoriteOnly = false;
    this.page = 0;
    this.load();
  }

  onPage(e: PageEvent) {
    this.page = e.pageIndex;
    this.size = e.pageSize;
    this.load();
  }

  toggle(j: Job, checked: boolean) {
    this.api.setApplied(j.id, checked).subscribe(() => {
      this.loadSummary();
      this.load();
    });
  }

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

  toggleSaved(j: Job) {
    const next = !j.saved;
    this.api.setSaved(j.id, next).subscribe({
      next: () => {
        j.saved = next;
        this.bar.open(next ? 'Saved to Saved Jobs' : 'Removed from Saved Jobs', undefined, { duration: 2000 });
      },
      error: (err) => this.bar.open(err?.error?.error || 'Could not save job — restart backend to enable Save/Bookmark', 'OK', { duration: 4000 })
    });
  }

  hide(j: Job) {
    this.api.setHidden(j.id, true).subscribe({
      next: () => {
        const ref = this.bar.open('Job hidden', 'Undo', { duration: 4000 });
        ref.onAction().subscribe(() => this.api.setHidden(j.id, false).subscribe(() => this.load()));
        this.loadSummary();
        this.load();
      },
      error: (err) => this.bar.open(err?.error?.error || 'Could not hide job — restart backend', 'OK', { duration: 4000 })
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
    const matched = this.matchedFilter === 'matched' ? true : null;
    this.api.jobs(matched, false, this.page, this.size, false, {
      ...(this.isGlobal ? { categories: ['GLOBAL_OTHER', 'INDIA_MNC'] } : { category: 'USA_GCC' }),
      companyId: this.companyId,
      q: this.q,
      location: this.location,
      sort: this.sort,
      favoriteOnly: this.favoriteOnly
    }).subscribe(p => {
      this.rows.set(p.content);
      this.total.set(p.totalElements);
    });
  }
}
