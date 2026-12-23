import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService, KeywordSummary, Profile, ProfileSkillCoverage } from '../api.service';

@Component({
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatProgressBarModule],
  styles: [`
    .keywords-page { display: flex; flex-direction: column; gap: 16px; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
    .stat-box { padding: 14px 16px; border-radius: 12px; background: var(--jp-surface-subtle, #f8fafc); border: 1px solid var(--jp-border, #e2e8f0); }
    .stat-label { font-size: 12px; color: var(--jp-muted, #64748b); text-transform: uppercase; letter-spacing: 0.04em; font-weight: 600; }
    .stat-value { font-size: 26px; font-weight: 700; color: var(--jp-text, #0f172a); margin-top: 4px; font-variant-numeric: tabular-nums; display: flex; align-items: center; gap: 10px; min-height: 34px; }
    .stat-skeleton { height: 26px; width: 64px; border-radius: 8px; background: linear-gradient(90deg, var(--jp-surface-subtle, #f1f5f9) 25%, var(--jp-surface-hover, #e2e8f0) 50%, var(--jp-surface-subtle, #f1f5f9) 75%); background-size: 200% 100%; animation: jpShimmer 1.3s ease-in-out infinite; }
    .stat-pop { animation: jpPop 0.35s ease-out; }
    @keyframes jpPop { 0% { opacity: 0; transform: translateY(6px) scale(0.96); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
    .stat-box-active { border-color: rgba(99, 102, 241, 0.45); box-shadow: 0 0 0 1px rgba(99, 102, 241, 0.15); }
    .card-header { padding: 16px 16px 8px; }
    .card-subtitle { margin: 4px 0 0; color: var(--jp-muted, #64748b); font-size: 13px; line-height: 1.5; }
    .section-heading { margin: 18px 0 6px; font-size: 15px; font-weight: 600; color: var(--jp-text, #0f172a); }
    .actions-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-top: 8px; }
    .chip-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .chip-btn { border-radius: 999px !important; font-size: 13px; padding: 0 14px; height: 34px; display: inline-flex; align-items: center; gap: 6px; }
    .chip-count { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: var(--jp-primary-soft, #e0e7ff); color: var(--jp-primary-soft-text, #3730a3); font-weight: 600; }
    .coverage-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; margin-top: 10px; border: 1px solid var(--jp-border, #e2e8f0); border-radius: 10px; }
    .coverage-table { width: 100%; min-width: 560px; border-collapse: collapse; }
    .coverage-table th, .coverage-table td { text-align: left; padding: 12px 14px; border-bottom: 1px solid var(--jp-border, #e2e8f0); font-size: 13px; color: var(--jp-text, #0f172a); vertical-align: middle; }
    .coverage-table th { font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--jp-text-secondary, #475569); background: var(--jp-surface-subtle, #f8fafc); }
    .coverage-table tr:last-child td { border-bottom: none; }
    .bar-cell { min-width: 140px; }
    .bar-track { width: 100%; height: 8px; border-radius: 999px; background: var(--jp-surface-hover, #e2e8f0); overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 999px; transition: width 0.25s ease; }
    .bar-high { background: #10b981; }
    .bar-mid { background: #6366f1; }
    .bar-low { background: #f59e0b; }
    .explain-box { margin-top: 10px; padding: 10px 14px; border-radius: 10px; background: var(--jp-surface-subtle, #f8fafc); border: 1px solid var(--jp-border, #e2e8f0); font-size: 12.5px; color: var(--jp-muted, #64748b); line-height: 1.5; }
    .error-text { color: #ef4444; font-size: 13px; margin-top: 8px; }
    .analyzing-banner { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 12px; background: var(--jp-primary-soft, #e0e7ff); color: var(--jp-primary-soft-text, #312e81); font-size: 13px; font-weight: 500; border: 1px solid rgba(99, 102, 241, 0.35); }
    .pulse-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--jp-primary, #6366f1); flex-shrink: 0; animation: jpPulse 1.2s ease-in-out infinite; }
    @keyframes jpPulse { 0%, 100% { transform: scale(0.85); opacity: 0.55; } 50% { transform: scale(1.25); opacity: 1; } }
    .spin-ring { width: 16px; height: 16px; border: 2.5px solid rgba(99, 102, 241, 0.25); border-top-color: var(--jp-primary, #6366f1); border-radius: 50%; flex-shrink: 0; animation: jpSpin 0.8s linear infinite; }
    @keyframes jpSpin { to { transform: rotate(360deg); } }
    .loading-box { display: flex; align-items: center; gap: 12px; padding: 18px 14px; color: var(--jp-muted, #64748b); font-size: 13.5px; }
    .skeleton-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    .skeleton-pill { height: 32px; width: 108px; border-radius: 999px; background: linear-gradient(90deg, var(--jp-surface-subtle, #f1f5f9) 25%, var(--jp-surface-hover, #e2e8f0) 50%, var(--jp-surface-subtle, #f1f5f9) 75%); background-size: 200% 100%; animation: jpShimmer 1.3s ease-in-out infinite; }
    @keyframes jpShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
    @media (max-width: 640px) {
      .card-header { padding: 12px 12px 4px; }
      .actions-row button { width: 100%; }
      .stat-value { font-size: 22px; }
      .chip-btn { font-size: 12.5px; height: 32px; padding: 0 11px; }
    }
  `],
  template: `
  <div class="page keywords-page">
    @if (rescoring()) {
      <div class="analyzing-banner">
        <span class="spin-ring"></span>
        <span>Skill saved to your Profile! Recalculating job match scores in the background…</span>
      </div>
    }
    <div class="stats-grid">
      <div class="stat-box" [class.stat-box-active]="busy()">
        <div class="stat-label">Your Skills</div>
        <div class="stat-value">
          @if (busy()) {
            <span class="spin-ring"></span>
            <span class="stat-skeleton" style="width:42px"></span>
          } @else {
            <span class="stat-pop">{{ skillCount() }}</span>
          }
        </div>
      </div>
      <div class="stat-box" [class.stat-box-active]="busy()">
        <div class="stat-label">Jobs Analyzed</div>
        <div class="stat-value">
          @if (busy()) {
            <span class="spin-ring"></span>
            <span class="stat-skeleton"></span>
          } @else {
            <span class="stat-pop">{{ summary()?.jobsAnalyzed ?? 0 }}</span>
          }
        </div>
      </div>
      <div class="stat-box" [class.stat-box-active]="busy()">
        <div class="stat-label">Suggested Skills</div>
        <div class="stat-value">
          @if (busy()) {
            <span class="spin-ring"></span>
            <span class="stat-skeleton"></span>
          } @else {
            <span class="stat-pop">{{ summary()?.missingCommonKeywords?.length ?? 0 }}</span>
          }
        </div>
      </div>
    </div>

    <mat-card>
      <mat-card-header class="card-header">
        <mat-card-title>Your Profile Skills</mat-card-title>
        <mat-card-subtitle class="card-subtitle">
          These skills are used to score and match every job across the portal. Edit them below (comma separated) and save.
        </mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
        <mat-form-field class="full" appearance="outline">
          <mat-label>Skills (comma separated)</mat-label>
          <textarea matInput rows="3" [(ngModel)]="keywords" placeholder="e.g. Java, Spring Boot, Microservices, AWS, SQL"></textarea>
        </mat-form-field>
        <div class="actions-row">
          <button mat-flat-button color="primary" [disabled]="saving()" (click)="save()">
            {{ saving() && !addingKeyword() ? 'Saving & recalculating…' : 'Save skills & recalculate matches' }}
          </button>
        </div>
        @if (errorMsg()) {
          <p class="error-text">{{ errorMsg() }}</p>
        }
      </mat-card-content>
    </mat-card>

    <mat-card>
      <mat-card-header class="card-header">
        <mat-card-title>Suggested Skills Missing From Your Profile</mat-card-title>
        <mat-card-subtitle class="card-subtitle">
          Tap any skill below to add it to your profile and automatically recalculate match scores. Only add skills you actually know.
        </mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
        @if (busy()) {
          <div class="loading-box">
            <span class="spin-ring"></span>
            <span>Analyzing recent job descriptions for missing skills…</span>
          </div>
          <div class="skeleton-grid">
            <span class="skeleton-pill"></span>
            <span class="skeleton-pill" style="width:130px"></span>
            <span class="skeleton-pill" style="width:94px"></span>
            <span class="skeleton-pill" style="width:142px"></span>
            <span class="skeleton-pill" style="width:116px"></span>
          </div>
        } @else {
          @if (summary(); as s) {
            @if (s.missingCommonKeywords.length) {
              <div class="chip-grid">
                @for (suggestion of s.missingCommonKeywords; track suggestion.keyword) {
                  <button mat-stroked-button class="chip-btn" type="button"
                    [disabled]="saving()"
                    (click)="add(suggestion.keyword)"
                    [title]="'Appears in ' + suggestion.jobCount + ' matching job descriptions'">
                    <span>{{ addingKeyword() === suggestion.keyword ? 'Adding…' : '+ ' + suggestion.keyword }}</span>
                    <span class="chip-count">{{ suggestion.jobCount }} jobs</span>
                  </button>
                }
              </div>
            } @else {
              <p class="muted">You already have all common skills found in your recent job descriptions.</p>
            }
          }
        }
      </mat-card-content>
    </mat-card>

    <mat-card>
      <mat-card-header class="card-header">
        <mat-card-title>How Well Your Skills Match Recent Jobs</mat-card-title>
        <mat-card-subtitle class="card-subtitle">
          Shows how often each skill on your profile appears in the {{ summary()?.jobsAnalyzed ?? 0 }} analyzed job descriptions.
        </mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
        @if (busy()) {
          <div class="loading-box">
            <span class="spin-ring"></span>
            <span>Calculating your skill coverage across recent jobs…</span>
          </div>
          <mat-progress-bar mode="indeterminate" />
        } @else {
          @if (summary(); as s) {
            @if (s.profileSkillCoverage.length) {
              <div class="explain-box">
                <strong>How to read this table:</strong> Skills with a higher % appear in more job descriptions. When a job does not list one of your profile skills, your match score loses a small share of the 50 skill points.
              </div>
              <div class="coverage-wrap">
                <table class="coverage-table">
                  <thead>
                    <tr>
                      <th>Your Skill</th>
                      <th>Appears In</th>
                      <th>Coverage</th>
                      <th>Missing From</th>
                      <th>Score Impact</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (skill of s.profileSkillCoverage; track skill.keyword) {
                      <tr>
                        <td><strong>{{ skill.keyword }}</strong></td>
                        <td>{{ skill.jobsWithKeyword }} / {{ s.jobsAnalyzed }} jobs ({{ pct(skill, s.jobsAnalyzed) }}%)</td>
                        <td class="bar-cell">
                          <div class="bar-track">
                            <div class="bar-fill" [class]="barClass(skill, s.jobsAnalyzed)" [style.width.%]="pct(skill, s.jobsAnalyzed)"></div>
                          </div>
                        </td>
                        <td>{{ skill.jobsMissingKeyword }} jobs</td>
                        <td>-{{ skill.pointsLostPerMissingJob }} pts</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="muted">Add at least one skill above to see how well it matches recent jobs.</p>
            }
          }
        }
      </mat-card-content>
    </mat-card>
  </div>`
})
export class KeywordsComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private bar = inject(MatSnackBar);
  private rescoreTimer?: ReturnType<typeof setTimeout>;

  keywords = '';
  private profile: Profile | null = null;
  summary = signal<KeywordSummary | null>(null);
  saving = signal(false);
  rescoring = signal(false);
  addingKeyword = signal<string | null>(null);
  errorMsg = signal<string | null>(null);
  busy = () => !this.summary() || this.saving() || this.rescoring();

  ngOnDestroy() {
    if (this.rescoreTimer) clearTimeout(this.rescoreTimer);
  }

  private flashRescoring() {
    this.rescoring.set(true);
    if (this.rescoreTimer) clearTimeout(this.rescoreTimer);
    this.rescoreTimer = setTimeout(() => this.rescoring.set(false), 6000);
  }

  skillCount(): number {
    return this.keywords.split(',').map(s => s.trim()).filter(Boolean).length;
  }

  pct(skill: ProfileSkillCoverage, total: number): number {
    if (!total || total <= 0) return 0;
    return Math.round((skill.jobsWithKeyword / total) * 100);
  }

  barClass(skill: ProfileSkillCoverage, total: number): string {
    const p = this.pct(skill, total);
    if (p >= 50) return 'bar-fill bar-high';
    if (p >= 20) return 'bar-fill bar-mid';
    return 'bar-fill bar-low';
  }

  ngOnInit() {
    this.api.profile().subscribe({
      next: profile => {
        this.profile = profile;
        this.keywords = profile.skills ?? '';
      },
      error: () => this.errorMsg.set('Could not load profile skills. Make sure the backend is running.')
    });
    this.api.profileKeywords().subscribe({
      next: summary => this.summary.set(summary),
      error: () => this.errorMsg.set('Could not load keyword suggestions from the backend.')
    });
  }

  add(keyword: string) {
    if (this.saving()) return;
    this.errorMsg.set(null);
    this.saving.set(true);
    this.addingKeyword.set(keyword);
    this.api.addProfileKeyword(keyword).subscribe({
      next: summary => {
        this.summary.set(summary);
        this.keywords = summary.profileKeywords ?? this.keywords;
        if (this.profile) {
          this.profile = { ...this.profile, skills: this.keywords };
        }
        this.saving.set(false);
        this.addingKeyword.set(null);
        this.flashRescoring();
      },
      error: err => {
        this.saving.set(false);
        this.addingKeyword.set(null);
        const msg = err?.error?.error || `Failed to add "${keyword}". Check backend logs.`;
        this.errorMsg.set(msg);
        this.bar.open(msg, 'OK', { duration: 4000 });
      }
    });
  }

  save() {
    if (!this.profile || this.saving()) return;
    this.errorMsg.set(null);
    this.saving.set(true);
    this.addingKeyword.set(null);
    this.api.saveProfile({ ...this.profile, skills: this.keywords }).subscribe({
      next: profile => {
        this.profile = profile;
        this.keywords = profile.skills ?? '';
        this.flashRescoring();
        this.api.profileKeywords().subscribe({
          next: summary => {
            this.summary.set(summary);
            this.saving.set(false);
          },
          error: () => this.saving.set(false)
        });
      },
      error: err => {
        this.saving.set(false);
        const msg = err?.error?.error || 'Failed to save skills.';
        this.errorMsg.set(msg);
        this.bar.open(msg, 'OK', { duration: 4000 });
      }
    });
  }
}
