import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { ApiService, Stats } from '../api.service';

@Component({
  standalone: true,
  imports: [
    RouterLink, DatePipe, MatButtonModule, MatButtonToggleModule,
    MatCardModule, MatIconModule, MatProgressBarModule, MatTableModule
  ],
  styles: [`
    .dash-page { display: flex; flex-direction: column; gap: 16px; }
    .hero-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; }
    .hero-title { margin: 0; font-size: 20px; font-weight: 600; color: var(--jp-text, #0f172a); letter-spacing: -0.01em; }
    .hero-sub { margin: 4px 0 0; font-size: 13px; color: var(--jp-muted, #64748b); }
    .quick-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px; }
    .kpi-card {
      display: block; text-decoration: none; color: inherit;
      padding: 16px 18px; border-radius: var(--jp-radius, 14px);
      background: var(--jp-surface, #ffffff); border: 1px solid var(--jp-border, #e2e8f0);
      box-shadow: var(--jp-shadow-sm); transition: border-color 0.15s ease, transform 0.15s ease;
      cursor: pointer;
    }
    .kpi-card:hover { border-color: var(--jp-primary, #6366f1); transform: translateY(-1px); text-decoration: none; }
    .kpi-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .kpi-label { font-size: 11.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--jp-muted, #64748b); }
    .kpi-icon { font-size: 18px; width: 18px; height: 18px; color: var(--jp-primary, #6366f1); opacity: 0.9; }
    .kpi-val { font-size: 28px; font-weight: 700; color: var(--jp-text, #0f172a); margin: 6px 0 4px; font-variant-numeric: tabular-nums; line-height: 1.15; }
    .kpi-sub { font-size: 12px; color: var(--jp-muted, #64748b); }

    .status-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; padding: 3px 9px; border-radius: 999px; }
    .status-SUCCESS { background: rgba(16, 185, 129, 0.16); color: #10b981; }
    .status-PARTIAL { background: rgba(245, 158, 11, 0.16); color: #f59e0b; }
    .status-RUNNING { background: rgba(56, 189, 248, 0.18); color: #38bdf8; }
    .status-INTERRUPTED, .status-FAILED { background: rgba(239, 68, 68, 0.16); color: #ef4444; }
    .status-IDLE { background: var(--jp-surface-subtle, #f8fafc); color: var(--jp-muted, #64748b); }

    .cat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
    .cat-card {
      display: flex; flex-direction: column; gap: 8px; text-decoration: none; color: inherit;
      padding: 14px 16px; border-radius: 12px;
      background: var(--jp-surface-subtle, #f8fafc); border: 1px solid var(--jp-border, #e2e8f0);
      transition: border-color 0.15s ease;
    }
    .cat-card:hover { border-color: var(--jp-primary, #6366f1); text-decoration: none; }
    .cat-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    .cat-name { font-weight: 600; font-size: 14px; color: var(--jp-text, #0f172a); }
    .cat-nums { font-size: 12.5px; color: var(--jp-text-secondary, #475569); font-variant-numeric: tabular-nums; }

    .card-head-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
    .card-title { margin: 0; font-size: 16px; font-weight: 600; color: var(--jp-text, #0f172a); }

    .match-list { display: flex; flex-direction: column; gap: 8px; }
    .match-item {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      padding: 10px 14px; border-radius: 10px;
      background: var(--jp-surface-subtle, #f8fafc); border: 1px solid var(--jp-border, #e2e8f0);
    }
    .match-left { display: flex; flex-direction: column; gap: 3px; min-width: 220px; flex: 1; }
    .match-title { font-weight: 600; font-size: 14px; }
    .match-meta { font-size: 12px; color: var(--jp-muted, #64748b); display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .match-right { display: flex; align-items: center; gap: 8px; }
    .score-pill { font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: rgba(16, 185, 129, 0.16); color: #10b981; font-variant-numeric: tabular-nums; }

    .filter-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
    .search-input {
      height: 36px; padding: 0 12px; border-radius: 999px; font-size: 13px; min-width: 210px;
      background: var(--jp-surface-subtle, #f8fafc); color: var(--jp-text, #0f172a);
      border: 1px solid var(--jp-border, #e2e8f0); outline: none; font-family: inherit;
    }
    .search-input:focus { border-color: var(--jp-primary, #6366f1); }
    .ratio-wrap { display: flex; align-items: center; gap: 10px; }
    .ratio-bar { flex: 1; min-width: 80px; }
    .ratio-pct { width: 42px; text-align: right; font-size: 12px; font-weight: 600; color: var(--jp-text-secondary, #475569); font-variant-numeric: tabular-nums; }

    .jp-modal-backdrop { position: fixed; inset: 0; background: rgba(2, 6, 23, 0.62); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 1200; }
    .jp-modal-box { width: 100%; max-width: 420px; background: var(--jp-surface, #ffffff); color: var(--jp-text, #0f172a); border: 1px solid var(--jp-border, #e2e8f0); border-radius: var(--jp-radius, 14px); box-shadow: var(--jp-shadow-md); padding: 22px 24px; }
    .jp-modal-title { margin: 0 0 8px; font-size: 17px; font-weight: 600; }
    .jp-modal-body { margin: 0 0 18px; font-size: 13.5px; color: var(--jp-text-secondary, #475569); line-height: 1.5; }
    .jp-modal-actions { display: flex; justify-content: flex-end; gap: 10px; }

    @media (max-width: 640px) {
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
      .search-input { width: 100%; }
    }
  `],
  template: `
  <div class="page dash-page">
    <mat-card>
      <mat-card-content>
        <div class="hero-row">
          <div>
            <h2 class="hero-title">Dashboard Overview</h2>
            <p class="hero-sub">
              @if (s(); as d) {
                Monitoring <b>{{ d.enabledCompanies ?? d.companies }}</b> active companies · <b>{{ d.freshnessDays || 10 }}</b>-day freshness window
              } @else {
                Loading live discovery and matching metrics…
              }
            </p>
          </div>
          <div class="quick-actions">
            @if (isRunning()) {
              <button mat-stroked-button color="warn" [disabled]="actionBusy()" (click)="stopRun()">
                <mat-icon>stop_circle</mat-icon>
                {{ actionBusy() ? 'Stopping…' : 'Stop Run' }}
              </button>
            } @else {
              <button mat-flat-button color="primary" [disabled]="actionBusy() || loading()" (click)="startRun()">
                <mat-icon>play_arrow</mat-icon>
                {{ actionBusy() ? 'Starting…' : 'Run Discovery Now' }}
              </button>
              <button mat-stroked-button color="primary" [disabled]="actionBusy() || loading()" (click)="startRun('non-workday')"
                title="Run all companies that do not use Workday">
                <mat-icon>business</mat-icon>
                {{ actionBusy() ? 'Starting…' : 'Run Normal' }}
              </button>
              <button mat-stroked-button color="accent" [disabled]="actionBusy() || loading()" (click)="startRun('workday')"
                title="Run all companies using Workday">
                <mat-icon>work_outline</mat-icon>
                {{ actionBusy() ? 'Starting…' : 'Run Workday' }}
              </button>
            }
            <a mat-stroked-button routerLink="/jobs"><mat-icon>work</mat-icon> Matched Jobs</a>
            <a mat-stroked-button routerLink="/resume"><mat-icon>description</mat-icon> Resume & ATS</a>
          </div>
        </div>
        @if (lastTriggeredUrl(); as url) {
          <p class="hero-sub" style="margin-top:8px;font-family:monospace;font-size:12px">Calling: POST {{ url }}</p>
        }
      </mat-card-content>
    </mat-card>

    @if (loading() && !s()) {
      <mat-progress-bar mode="indeterminate" />
    }

    @if (s(); as s) {
      <div class="kpi-grid">
        <a class="kpi-card" routerLink="/jobs">
          <div class="kpi-top"><span class="kpi-label">Matched to Profile</span><mat-icon class="kpi-icon">verified</mat-icon></div>
          <div class="kpi-val">{{ s.matched }}</div>
          <div class="kpi-sub">{{ pct(s.matched, s.discovered) }}% of {{ s.discovered }} discovered</div>
        </a>

        <a class="kpi-card" routerLink="/new-today">
          <div class="kpi-top"><span class="kpi-label">New Today (24h)</span><mat-icon class="kpi-icon">fiber_new</mat-icon></div>
          <div class="kpi-val">{{ s.newToday ?? 0 }}</div>
          <div class="kpi-sub">{{ s.newTodayMatched ?? 0 }} matched your profile</div>
        </a>

        <a class="kpi-card" routerLink="/saved">
          <div class="kpi-top"><span class="kpi-label">Saved Jobs</span><mat-icon class="kpi-icon">bookmark</mat-icon></div>
          <div class="kpi-val">{{ s.saved ?? 0 }}</div>
          <div class="kpi-sub">Bookmarked to review</div>
        </a>

        <a class="kpi-card" routerLink="/applied">
          <div class="kpi-top"><span class="kpi-label">Applied Jobs</span><mat-icon class="kpi-icon">task_alt</mat-icon></div>
          <div class="kpi-val">{{ s.applied ?? 0 }}</div>
          <div class="kpi-sub">Tracked applications</div>
        </a>

        <a class="kpi-card" routerLink="/companies">
          <div class="kpi-top"><span class="kpi-label">Companies</span><mat-icon class="kpi-icon">business</mat-icon></div>
          <div class="kpi-val">{{ s.companies }}</div>
          <div class="kpi-sub">
            {{ s.enabledCompanies ?? s.companies }} enabled@if ((s.failingCompanies ?? 0) > 0) { · {{ s.failingCompanies }} paused }
          </div>
        </a>

        <a class="kpi-card" routerLink="/scheduler">
          <div class="kpi-top"><span class="kpi-label">Last Run</span><mat-icon class="kpi-icon">schedule</mat-icon></div>
          <div style="margin: 8px 0 6px;">
            <span [class]="'status-pill status-' + (s.lastRun?.status || 'IDLE')">
              {{ s.lastRun?.status || 'NEVER' }}
            </span>
          </div>
          <div class="kpi-sub">
            @if (s.lastRun) {
              {{ s.lastRun.companiesScanned }} scanned · +{{ s.lastRun.newJobs }} new · {{ s.lastRun.startedAt | date:'short' }}
            } @else {
              No runs recorded yet
            }
          </div>
        </a>
      </div>

      @if (s.categoryBreakdown?.length) {
        <div class="cat-grid">
          @for (c of (s.categoryBreakdown ?? []); track c.category) {
            <a class="cat-card" [routerLink]="c.category === 'USA_GCC' ? '/usa-gcc' : '/global-mnc'">
              <div class="cat-head">
                <span class="cat-name">{{ c.label }}</span>
                <span class="cat-nums"><b>{{ c.matched }}</b> matched / {{ c.openings }} openings</span>
              </div>
              <mat-progress-bar mode="determinate" [value]="pct(c.matched, c.openings)" />
            </a>
          }
        </div>
      }

      @if (s.topMatches?.length) {
        <mat-card>
          <mat-card-content>
            <div class="card-head-row">
              <h3 class="card-title">Newest Top Matches</h3>
              <a mat-button color="primary" routerLink="/jobs">View all matched →</a>
            </div>
            <div class="match-list">
              @for (m of (s.topMatches ?? []); track m.id) {
                <div class="match-item">
                  <div class="match-left">
                    <a class="match-title" [href]="m.url" target="_blank" rel="noopener">{{ m.title }}</a>
                    <div class="match-meta">
                      <span><b>{{ m.companyName }}</b></span>
                      @if (m.location) { <span>· {{ m.location }}</span> }
                      @if (m.postedDate) { <span>· {{ m.postedDate | date:'MMM d, y' }}</span> }
                    </div>
                  </div>
                  <div class="match-right">
                    <span class="score-pill">{{ m.matchScore }}%</span>
                    <a mat-icon-button [href]="referralUrl(m.companyName)" target="_blank" rel="noopener"
                       title="Find people at this company on LinkedIn (India) for referral">
                      <mat-icon>group</mat-icon>
                    </a>
                  </div>
                </div>
              }
            </div>
          </mat-card-content>
        </mat-card>
      }

      <mat-card>
        <mat-card-content>
          <div class="card-head-row">
            <h3 class="card-title">Company-wise statistics ({{ filteredCompanies().length }})</h3>
            <div class="filter-bar">
              <input class="search-input" type="search" placeholder="Search company…"
                     [value]="companyQuery()" (input)="companyQuery.set($any($event.target).value)">
              <mat-button-toggle-group [value]="companyFilter()" (change)="companyFilter.set($event.value)">
                <mat-button-toggle value="openings">With Openings</mat-button-toggle>
                <mat-button-toggle value="matched">Matched Only</mat-button-toggle>
                <mat-button-toggle value="all">All</mat-button-toggle>
              </mat-button-toggle-group>
            </div>
          </div>

          <div class="scroll">
            <table mat-table [dataSource]="filteredCompanies()" class="full">
              <ng-container matColumnDef="company">
                <th mat-header-cell *matHeaderCellDef>Company</th>
                <td mat-cell *matCellDef="let r" style="font-weight:500">{{ r.company }}</td>
              </ng-container>
              <ng-container matColumnDef="openings">
                <th mat-header-cell *matHeaderCellDef>Openings ({{ s.freshnessDays || 10 }} days)</th>
                <td mat-cell *matCellDef="let r">{{ r.openings }}</td>
              </ng-container>
              <ng-container matColumnDef="matched">
                <th mat-header-cell *matHeaderCellDef>Matched</th>
                <td mat-cell *matCellDef="let r">{{ r.matched }}</td>
              </ng-container>
              <ng-container matColumnDef="ratio">
                <th mat-header-cell *matHeaderCellDef style="width:32%">Match ratio</th>
                <td mat-cell *matCellDef="let r">
                  <div class="ratio-wrap">
                    <mat-progress-bar class="ratio-bar" mode="determinate" [value]="pct(r.matched, r.openings)" />
                    <span class="ratio-pct">{{ pct(r.matched, r.openings) }}%</span>
                  </div>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="cols"></tr>
              <tr mat-row *matRowDef="let r; columns: cols"></tr>
            </table>
          </div>
          @if (!filteredCompanies().length) {
            <p class="muted" style="margin:12px 0 0">No companies match this filter yet. Try switching to <b>All</b> or run discovery.</p>
          }
        </mat-card-content>
      </mat-card>
    } @else if (!loading()) {
      <mat-card>
        <mat-card-content>
          <p class="muted" style="margin:0 0 10px">Could not load dashboard metrics (backend may be starting up).</p>
          <button mat-stroked-button color="primary" (click)="reload()">Retry</button>
        </mat-card-content>
      </mat-card>
    }

    @if (errorBox(); as errMsg) {
      <div class="jp-modal-backdrop" (click)="errorBox.set(null)">
        <div class="jp-modal-box" (click)="$event.stopPropagation()">
          <h3 class="jp-modal-title">Notice</h3>
          <p class="jp-modal-body">{{ errMsg }}</p>
          <div class="jp-modal-actions">
            <button mat-flat-button color="primary" (click)="errorBox.set(null)">OK</button>
          </div>
        </div>
      </div>
    }
  </div>`
})
export class DashboardComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  s = signal<Stats | null>(null);
  loading = signal(true);
  actionBusy = signal(false);
  lastTriggeredUrl = signal<string | null>(null);
  companyQuery = signal('');
  companyFilter = signal<'openings' | 'matched' | 'all'>('openings');
  errorBox = signal<string | null>(null);
  cols = ['company', 'openings', 'matched', 'ratio'];
  private pollTimer?: ReturnType<typeof setInterval>;

  isRunning = computed(() => this.s()?.lastRun?.status === 'RUNNING');

  filteredCompanies = computed(() => {
    const list = this.s()?.byCompany ?? [];
    const q = this.companyQuery().trim().toLowerCase();
    const filter = this.companyFilter();
    return list.filter(c => {
      if (filter === 'openings' && c.openings <= 0) return false;
      if (filter === 'matched' && c.matched <= 0) return false;
      if (q && !c.company.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  ngOnInit() {
    this.loadStats();
  }

  reload() {
    this.loading.set(true);
    this.loadStats();
  }

  ngOnDestroy() {
    this.stopPolling();
  }

  private loadStats() {
    this.api.stats().subscribe({
      next: x => {
        this.s.set(x);
        this.loading.set(false);
        if (x.lastRun?.status === 'RUNNING') this.ensurePolling();
        else this.stopPolling();
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  private ensurePolling() {
    if (this.pollTimer) return;
    this.pollTimer = setInterval(() => this.loadStats(), 5000);
  }

  private stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
  }

  startRun(scope?: 'non-workday' | 'workday') {
    if (this.actionBusy()) return;
    this.actionBusy.set(true);
    this.lastTriggeredUrl.set(this.api.triggerUrl(scope));
    this.api.trigger(scope).subscribe({
      next: () => {
        this.actionBusy.set(false);
        setTimeout(() => this.loadStats(), 700);
      },
      error: err => {
        this.actionBusy.set(false);
        this.errorBox.set(err?.error?.error || 'Could not start discovery run.');
      }
    });
  }

  stopRun() {
    if (this.actionBusy()) return;
    this.actionBusy.set(true);
    this.api.stopRun().subscribe({
      next: () => {
        this.actionBusy.set(false);
        setTimeout(() => this.loadStats(), 900);
      },
      error: err => {
        this.actionBusy.set(false);
        this.errorBox.set(err?.error?.error || 'Could not stop active run.');
      }
    });
  }

  pct(part: number, total: number): number {
    return total > 0 ? Math.min(100, Math.round((part * 100) / total)) : 0;
  }

  referralUrl(company: string): string {
    const q = encodeURIComponent(`${company} software engineer India`);
    return `https://www.linkedin.com/search/results/people/?keywords=${q}&geoUrn=%5B%22102713980%22%5D`;
  }
}
