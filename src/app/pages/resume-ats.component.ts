import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ApiService, AtsDashboard, AtsJobRow, ResumeStatus } from '../api.service';

@Component({
  standalone: true,
  imports: [
    DatePipe, MatButtonModule, MatButtonToggleModule, MatCardModule,
    MatChipsModule, MatIconModule, MatProgressBarModule, MatTableModule
  ],
  styles: [`
    .ats-page { display: flex; flex-direction: column; gap: 16px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
    .kpi-box { padding: 14px 16px; border-radius: 12px; background: var(--jp-surface-subtle, #f8fafc); border: 1px solid var(--jp-border, #e2e8f0); }
    .kpi-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--jp-muted, #64748b); }
    .kpi-val { font-size: 24px; font-weight: 700; color: var(--jp-text, #0f172a); margin-top: 4px; font-variant-numeric: tabular-nums; }
    .charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 16px; }
    .bar-row { display: grid; grid-template-columns: 110px 1fr 48px; align-items: center; gap: 10px; margin-bottom: 10px; font-size: 13px; }
    .bar-label { font-weight: 500; color: var(--jp-text-secondary, #475569); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bar-track { height: 10px; border-radius: 999px; background: var(--jp-surface-hover, #e2e8f0); overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 999px; background: var(--jp-primary, #6366f1); transition: width 0.3s ease; }
    .bar-fill-green { background: #10b981; }
    .bar-fill-amber { background: #f59e0b; }
    .bar-count { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--jp-text, #0f172a); }
    .toolbar-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
    .upload-label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
    .badge { font-size: 11px; padding: 2px 7px; border-radius: 999px; font-weight: 500; display: inline-block; margin: 2px; }
    .badge-hit { background: rgba(16, 185, 129, 0.16); color: #10b981; }
    .badge-miss { background: rgba(245, 158, 11, 0.16); color: #f59e0b; }
    .chip-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .chip-btn { border-radius: 999px !important; font-size: 12.5px; height: 32px; }
    .chip-staged { background: var(--jp-primary, #6366f1) !important; color: #ffffff !important; border-color: var(--jp-primary, #6366f1) !important; }
    .staged-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-top: 12px; padding: 10px 14px; border-radius: 10px; background: var(--jp-primary-soft, #e0e7ff); color: var(--jp-primary-soft-text, #312e81); }
    @media (max-width: 640px) {
      .charts-grid { grid-template-columns: 1fr; }
      .bar-row { grid-template-columns: 88px 1fr 40px; }
    }
  `],
  template: `
  <div class="page ats-page">
    <mat-card>
      <mat-card-content>
        <div class="toolbar-row">
          <div>
            <h2 style="margin:0;font-size:20px;font-weight:600">ATS Resume Dashboard</h2>
            <p class="muted" style="margin:4px 0 0">
              Upload your Overleaf <b>.tex</b> (recommended for categorized skill updates) or <b>.pdf</b> resume to benchmark every job, compare <b>Profile vs Resume ATS</b>, and download your updated <b>.pdf</b>.
            </p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
            <label mat-flat-button color="primary" class="upload-label">
              <mat-icon>upload_file</mat-icon>
              <span>{{ uploading() ? 'Analyzing…' : (status()?.hasResume ? 'Re-upload (.tex / .pdf)' : 'Upload Resume (.tex / .pdf)') }}</span>
              <input type="file" accept=".tex,.pdf,.txt,.md" hidden (change)="onUpload($event)">
            </label>
            <button mat-stroked-button [disabled]="downloading() || !status()?.hasTex" (click)="downloadPdf()"
              [title]="status()?.hasTex ? 'Compile updated .tex and download PDF' : 'Upload your Overleaf .tex file first to download compiled PDF'">
              <mat-icon>download</mat-icon>
              {{ downloading() ? 'Compiling PDF…' : 'Download ' + (status()?.pdfFileName || 'FIRSTNAME_LASTNAME_DEVELOPER.pdf') }}
            </button>
            <button mat-stroked-button [disabled]="downloadingTex() || !status()?.hasTex" (click)="downloadTex()"
              [title]="status()?.hasTex ? 'Download updated Overleaf .tex file' : 'Upload your Overleaf .tex file first'">
              <mat-icon>code</mat-icon>
              {{ downloadingTex() ? 'Preparing .tex…' : 'Download ' + (status()?.texFileName || 'FIRSTNAME_LASTNAME_DEVELOPER.tex') }}
            </button>
          </div>
        </div>
        @if (status(); as st) {
          @if (st.hasResume && st.extractedSkills) {
            <p class="muted" style="margin:10px 0 0">
              <b>Detected from Resume ({{ st.skillCount }} skills):</b> {{ st.extractedSkills }}
            </p>
          }
        }
      </mat-card-content>
    </mat-card>

    @if (loading()) {
      <mat-progress-bar mode="indeterminate" />
      <p class="muted">Scoring recent jobs against your uploaded resume…</p>
    } @else {
      @if (ats(); as d) {
        @if (!d.hasResume) {
          <mat-card><mat-card-content>
            <p class="muted">No resume uploaded yet. Click <b>Upload Resume (PDF/TXT)</b> above to generate your ATS analytics and job scores.</p>
          </mat-card-content></mat-card>
        } @else {
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Jobs Analyzed</div><div class="kpi-val">{{ d.totalJobsAnalyzed }}</div></div>
            <div class="kpi-box"><div class="kpi-label">Matched Jobs</div><div class="kpi-val">{{ d.matchedJobsCount }}</div></div>
            <div class="kpi-box"><div class="kpi-label">Matched Avg ATS</div><div class="kpi-val">{{ d.matchedAverageAtsScore }}%</div></div>
            <div class="kpi-box"><div class="kpi-label">Overall Avg ATS</div><div class="kpi-val">{{ d.averageAtsScore }}%</div></div>
            <div class="kpi-box"><div class="kpi-label">Best ATS Match</div><div class="kpi-val">{{ d.bestAtsScore }}%</div></div>
            <div class="kpi-box"><div class="kpi-label">Strong Fits (75%+)</div><div class="kpi-val">{{ d.highMatchJobs }}</div></div>
            <div class="kpi-box"><div class="kpi-label">Resume Skills</div><div class="kpi-val">{{ d.resumeSkillCount }}</div></div>
            <div class="kpi-box"><div class="kpi-label">ATS Readiness</div><div class="kpi-val" style="font-size:18px">{{ d.readinessLabel }}</div></div>
          </div>

          <div class="charts-grid">
            <mat-card>
              <mat-card-header><mat-card-title>ATS Score Distribution</mat-card-title></mat-card-header>
              <mat-card-content style="padding-top:10px">
                @for (b of d.scoreDistribution; track b.label) {
                  <div class="bar-row">
                    <span class="bar-label">{{ b.label }}%</span>
                    <div class="bar-track"><div class="bar-fill" [style.width.%]="pct(b.count, d.totalJobsAnalyzed)"></div></div>
                    <span class="bar-count">{{ b.count }}</span>
                  </div>
                }
              </mat-card-content>
            </mat-card>

            <mat-card>
              <mat-card-header><mat-card-title>Category-wise Average ATS</mat-card-title></mat-card-header>
              <mat-card-content style="padding-top:10px">
                @for (c of d.categoryBreakdown; track c.category) {
                  <div class="bar-row">
                    <span class="bar-label" [title]="c.category + ' (' + c.jobCount + ' jobs)'">{{ c.category }}</span>
                    <div class="bar-track"><div class="bar-fill bar-fill-green" [style.width.%]="c.avgAtsScore"></div></div>
                    <span class="bar-count">{{ c.avgAtsScore }}%</span>
                  </div>
                }
              </mat-card-content>
            </mat-card>

            <mat-card>
              <mat-card-header><mat-card-title>Top Missing Keywords</mat-card-title></mat-card-header>
              <mat-card-content style="padding-top:10px">
                @if (d.topMissingKeywords.length) {
                  @for (mk of d.topMissingKeywords.slice(0, 7); track mk.keyword) {
                    <div class="bar-row">
                      <span class="bar-label" [title]="mk.keyword">{{ mk.keyword }}</span>
                      <div class="bar-track"><div class="bar-fill bar-fill-amber" [style.width.%]="pct(mk.jobCount, d.matchedJobsCount || d.totalJobsAnalyzed)"></div></div>
                      <span class="bar-count">{{ mk.jobCount }}</span>
                    </div>
                  }
                } @else {
                  <p class="muted">Your resume covers all top requested keywords.</p>
                }
              </mat-card-content>
            </mat-card>
          </div>

          <mat-card>
            <mat-card-header>
              <mat-card-title>Stage Missing Keywords for Your Overleaf .tex</mat-card-title>
              <mat-card-subtitle>Click + to select missing skills. Nothing changes until you click <b>Add Keywords to .tex</b> — each skill is placed under its matching Overleaf category without touching any formatting.</mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>
              @if (d.topMissingKeywords.length) {
                <div class="chip-grid">
                  @for (mk of d.topMissingKeywords; track mk.keyword) {
                    <button mat-stroked-button type="button" class="chip-btn"
                      [class.chip-staged]="isStaged(mk.keyword)"
                      (click)="toggleStage(mk.keyword)">
                      {{ isStaged(mk.keyword) ? '✓ ' : '+ ' }}{{ mk.keyword }} ({{ mk.jobCount }})
                    </button>
                  }
                </div>
                @if (staged().length) {
                  <div class="staged-bar">
                    <span><b>{{ staged().length }}</b> keyword(s) staged: {{ staged().join(', ') }}</span>
                    <div style="display:flex;gap:8px">
                      <button mat-button type="button" (click)="staged.set([])">Clear</button>
                      <button mat-flat-button color="primary" type="button" [disabled]="saving() || !status()?.hasTex" (click)="commitStaged()">
                        {{ saving() ? 'Updating .tex…' : (status()?.hasTex ? 'Add Keywords to .tex' : 'Upload .tex file first') }}
                      </button>
                    </div>
                  </div>
                }
              } @else {
                <p class="muted">Your resume covers all top requested keywords.</p>
              }
            </mat-card-content>
          </mat-card>

          <mat-card>
            <mat-card-header>
              <mat-card-title>Jobs: Profile Score vs Resume ATS</mat-card-title>
              <mat-card-subtitle><b>Matched</b> matches the exact same list and newest-first order as your main Jobs &rarr; Matched tab.</mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>
              <div style="margin-bottom:12px">
                <mat-button-toggle-group [value]="tabFilter()" (change)="tabFilter.set($event.value)">
                  <mat-button-toggle value="matched">Matched ({{ d.matchedRankings.length }})</mat-button-toggle>
                  <mat-button-toggle value="strong-fit">Strong Fits 75%+ ({{ d.highMatchJobs }})</mat-button-toggle>
                  <mat-button-toggle value="usa-gcc">USA GCCs</mat-button-toggle>
                  <mat-button-toggle value="india-mnc">Matched India MNCs</mat-button-toggle>
                  <mat-button-toggle value="all">All Recent ({{ d.allRankings.length }})</mat-button-toggle>
                </mat-button-toggle-group>
              </div>
              <div class="scroll">
                <table mat-table [dataSource]="visibleRows(d)" class="full">
                  <ng-container matColumnDef="company"><th mat-header-cell *matHeaderCellDef>Company</th><td mat-cell *matCellDef="let r">{{ r.companyName }}</td></ng-container>
                  <ng-container matColumnDef="title"><th mat-header-cell *matHeaderCellDef>Title</th><td mat-cell *matCellDef="let r"><a [href]="r.url" target="_blank" rel="noopener">{{ r.title }}</a><div class="muted" style="font-size:11.5px">{{ r.location }}</div></td></ng-container>
                  <ng-container matColumnDef="posted"><th mat-header-cell *matHeaderCellDef>Posted</th><td mat-cell *matCellDef="let r">{{ r.sortDate | date:'shortDate' }}</td></ng-container>
                  <ng-container matColumnDef="profile"><th mat-header-cell *matHeaderCellDef>Profile</th><td mat-cell *matCellDef="let r"><mat-chip [highlighted]="r.profileMatched">{{ r.profileScore }}%</mat-chip></td></ng-container>
                  <ng-container matColumnDef="ats"><th mat-header-cell *matHeaderCellDef>ATS Score</th>
                    <td mat-cell *matCellDef="let r">
                      <b>{{ r.atsScore }}%</b>
                      <div class="muted" style="font-size:11px">Skills {{ r.skillsScore }}/55 · Title {{ r.titleScore }}/15 · Exp {{ r.experienceScore }}/15</div>
                    </td></ng-container>
                  <ng-container matColumnDef="matched"><th mat-header-cell *matHeaderCellDef>In Resume</th>
                    <td mat-cell *matCellDef="let r">
                      @for (m of r.matchedKeywords.slice(0, 4); track m) { <span class="badge badge-hit">{{ m }}</span> }
                    </td></ng-container>
                  <ng-container matColumnDef="missing"><th mat-header-cell *matHeaderCellDef>Missing from Resume</th>
                    <td mat-cell *matCellDef="let r">
                      @for (ms of r.missingKeywords.slice(0, 4); track ms) { <span class="badge badge-miss">{{ ms }}</span> }
                    </td></ng-container>
                  <ng-container matColumnDef="actions"><th mat-header-cell *matHeaderCellDef>Refer</th>
                    <td mat-cell *matCellDef="let r" style="white-space:nowrap">
                      <a mat-icon-button [href]="referralUrl(r)" target="_blank" rel="noopener" title="Find people at this company on LinkedIn (India) for referral">
                        <mat-icon>group</mat-icon>
                      </a>
                    </td></ng-container>
                  <tr mat-header-row *matHeaderRowDef="cols"></tr>
                  <tr mat-row *matRowDef="let row; columns: cols"></tr>
                </table>
              </div>
            </mat-card-content>
          </mat-card>
        }
      }
    }
  </div>`
})
export class ResumeAtsComponent implements OnInit {
  private api = inject(ApiService);
  private bar = inject(MatSnackBar);

  status = signal<ResumeStatus | null>(null);
  ats = signal<AtsDashboard | null>(null);
  loading = signal(true);
  uploading = signal(false);
  saving = signal(false);
  downloading = signal(false);
  downloadingTex = signal(false);
  staged = signal<string[]>([]);
  tabFilter = signal<'matched' | 'strong-fit' | 'usa-gcc' | 'india-mnc' | 'all'>('matched');
  cols = ['company', 'title', 'posted', 'profile', 'ats', 'matched', 'missing', 'actions'];

  ngOnInit() {
    this.api.resume().subscribe(s => this.status.set(s));
    this.loadAts();
  }

  private loadAts() {
    this.loading.set(true);
    this.api.atsDashboard().subscribe({
      next: d => { this.ats.set(d); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  onUpload(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.uploading.set(true);
    this.api.uploadResumeFile(file).subscribe({
      next: s => {
        this.uploading.set(false);
        this.status.set(s);
        this.bar.open(`Resume parsed (${s.skillCount} skills detected)!`, undefined, { duration: 3000 });
        this.loadAts();
      },
      error: err => {
        this.uploading.set(false);
        this.bar.open(err?.error?.error || 'Failed to parse resume', 'OK', { duration: 4000 });
      }
    });
  }

  isStaged(kw: string): boolean {
    return this.staged().includes(kw);
  }

  toggleStage(kw: string) {
    this.staged.update(list => list.includes(kw) ? list.filter(k => k !== kw) : [...list, kw]);
  }

  commitStaged() {
    const kws = this.staged();
    if (!kws.length || this.saving()) return;
    this.saving.set(true);
    this.api.addTexKeywords(kws).subscribe({
      next: s => {
        this.saving.set(false);
        this.staged.set([]);
        this.status.set(s);
        this.bar.open(`Added ${kws.length} keyword(s) into matching Overleaf categories!`, undefined, { duration: 3000 });
        this.loadAts();
      },
      error: err => {
        this.saving.set(false);
        this.bar.open(err?.error?.error || 'Failed to update .tex', 'OK', { duration: 4000 });
      }
    });
  }

  downloadPdf() {
    if (this.downloading()) return;
    this.downloading.set(true);
    this.api.preparePdfDownload().subscribe({
      next: res => {
        this.downloading.set(false);
        window.open(this.api.resumeDownloadFullUrl(res.downloadUrl), '_blank', 'noopener');
        this.bar.open('Downloading compiled PDF (server copy deleted after download)', undefined, { duration: 4000 });
      },
      error: err => {
        this.downloading.set(false);
        this.bar.open(err?.error?.error || 'Failed to compile .tex to PDF (ensure pdflatex/MiKTeX is installed)', 'OK', { duration: 6000 });
      }
    });
  }

  downloadTex() {
    if (this.downloadingTex()) return;
    this.downloadingTex.set(true);
    this.api.prepareTexDownload().subscribe({
      next: res => {
        this.downloadingTex.set(false);
        window.open(this.api.resumeDownloadFullUrl(res.downloadUrl), '_blank', 'noopener');
        this.bar.open('Downloading updated .tex (server copy deleted after download)', undefined, { duration: 4000 });
      },
      error: err => {
        this.downloadingTex.set(false);
        this.bar.open(err?.error?.error || 'Failed to prepare .tex download', 'OK', { duration: 4000 });
      }
    });
  }

  visibleRows(d: AtsDashboard): AtsJobRow[] {
    const f = this.tabFilter();
    if (f === 'matched') return d.matchedRankings;
    if (f === 'strong-fit') return d.allRankings.filter(r => r.atsScore >= 75);
    if (f === 'usa-gcc') return d.allRankings.filter(r => r.companyCategory === 'USA_GCC');
    if (f === 'india-mnc') return d.matchedRankings.filter(r => r.companyCategory === 'INDIA_MNC');
    return d.allRankings;
  }

  referralUrl(r: AtsJobRow): string {
    const q = encodeURIComponent(`${r.companyName} software engineer India`);
    return `https://www.linkedin.com/search/results/people/?keywords=${q}&geoUrn=%5B%22102713980%22%5D`;
  }

  pct(count: number, total: number): number {
    return total > 0 ? Math.min(100, Math.round((count / total) * 100)) : 0;
  }
}
