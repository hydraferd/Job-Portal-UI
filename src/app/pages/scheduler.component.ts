import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService, Run } from '../api.service';

@Component({
  standalone: true,
  imports: [DatePipe, MatCardModule, MatTableModule, MatButtonModule, MatExpansionModule, MatIconModule],
  styles: [`
    .jp-modal-backdrop { position: fixed; inset: 0; background: rgba(2, 6, 23, 0.62); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 1200; }
    .jp-modal-box { width: 100%; max-width: 440px; background: var(--jp-surface, #ffffff); color: var(--jp-text, #0f172a); border: 1px solid var(--jp-border, #e2e8f0); border-radius: var(--jp-radius, 14px); box-shadow: var(--jp-shadow-md); padding: 22px 24px; }
    .jp-modal-head { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
    .jp-modal-icon { width: 36px; height: 36px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .jp-modal-icon.confirm { background: rgba(239, 68, 68, 0.14); color: #ef4444; }
    .jp-modal-icon.success { background: rgba(16, 185, 129, 0.16); color: #10b981; }
    .jp-modal-icon.error { background: rgba(239, 68, 68, 0.14); color: #ef4444; }
    .jp-modal-title { margin: 0; font-size: 17px; font-weight: 600; color: var(--jp-text, #0f172a); }
    .jp-modal-body { margin: 0 0 18px; font-size: 13.5px; line-height: 1.55; color: var(--jp-text-secondary, #475569); }
    .jp-modal-actions { display: flex; justify-content: flex-end; gap: 10px; }
    .jp-seg-slider { display: inline-flex; align-items: center; gap: 4px; padding: 4px; border-radius: 999px; background: var(--jp-bg, rgba(148, 163, 184, 0.14)); border: 1px solid var(--jp-border, #e2e8f0); flex-shrink: 0; }
    .jp-seg-btn { border: 0; background: transparent; color: var(--jp-text-secondary, #475569); font-size: 13px; font-weight: 500; padding: 6px 14px; border-radius: 999px; cursor: pointer; transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease; white-space: nowrap; }
    .jp-seg-btn.active { background: #6366f1; color: #ffffff; box-shadow: 0 1px 4px rgba(99, 102, 241, 0.35); }
    @media (max-width: 600px) { .jp-seg-slider { width: 100%; } .jp-seg-btn { flex: 1; text-align: center; padding: 7px 10px; } }
  `],
  template: `
  <div class="page">
    <mat-card><mat-card-content class="row">
      <button mat-flat-button color="primary" [disabled]="running()" (click)="trigger()">{{ running() ? 'Running…' : 'Run all companies now' }}</button>
      <button mat-stroked-button color="primary" [disabled]="running()" (click)="trigger('non-workday')"
        title="Run all companies that do not use Workday">
        <mat-icon>play_arrow</mat-icon>
        {{ running() ? 'Running…' : 'Run Normal Companies' }}
      </button>
      <button mat-stroked-button color="accent" [disabled]="running()" (click)="trigger('workday')"
        title="Run all companies using Workday">
        <mat-icon>work_outline</mat-icon>
        {{ running() ? 'Running…' : 'Run Workday Companies' }}
      </button>
      @if (running()) {
        <button mat-stroked-button color="warn" [disabled]="stopping()" (click)="stop()">{{ stopping() ? 'Stopping…' : 'Stop run' }}</button>
      }
      <button mat-stroked-button color="warn" [disabled]="running() || deletingLogs()" (click)="askDeleteLogs()"
        title="Delete all scheduler execution history and error logs">
        <mat-icon>delete_sweep</mat-icon>
        {{ deletingLogs() ? 'Deleting…' : 'Delete Scheduler Logs' }}
      </button>
      <div class="jp-seg-slider" role="tablist" aria-label="Scheduler type">
        <button type="button" class="jp-seg-btn" [class.active]="!isWorkday()" (click)="setMode('hourly')" role="tab" [attr.aria-selected]="!isWorkday()">1-Hour Scheduler</button>
        <button type="button" class="jp-seg-btn" [class.active]="isWorkday()" (click)="setMode('workday')" role="tab" [attr.aria-selected]="isWorkday()">Workday Scheduler</button>
      </div>
      <span class="muted">{{ isWorkday()
        ? 'Workday scheduler execution history and error logs. Displays runs triggered by the Workday scheduler; execution logs show only failed companies and their exact error message.'
        : 'Discovery runs up to 3 companies concurrently with staggered starts. Automatic discovery follows APP_SCHEDULER_CRON (default every 1 hour); execution logs show only failed companies and their exact error message.' }}</span>
      @if (lastTriggeredUrl(); as url) {
        <span class="muted" style="width:100%;font-family:monospace;font-size:12px">Calling: POST {{ url }}</span>
      }
    </mat-card-content></mat-card>
    <mat-card><mat-card-header><mat-card-title>{{ isWorkday() ? 'Workday execution history' : 'Execution history' }}</mat-card-title></mat-card-header><mat-card-content class="scroll">
      <table mat-table [dataSource]="filteredRows()" class="full">
        <ng-container matColumnDef="started"><th mat-header-cell *matHeaderCellDef>Started</th><td mat-cell *matCellDef="let r">{{ r.startedAt | date:'short' }}</td></ng-container>
        <ng-container matColumnDef="trigger"><th mat-header-cell *matHeaderCellDef>Trigger</th><td mat-cell *matCellDef="let r">{{ r.triggerType }}</td></ng-container>
        <ng-container matColumnDef="status"><th mat-header-cell *matHeaderCellDef>Status</th><td mat-cell *matCellDef="let r">{{ r.status }}</td></ng-container>
        <ng-container matColumnDef="companies"><th mat-header-cell *matHeaderCellDef>Companies</th><td mat-cell *matCellDef="let r">{{ r.companiesScanned }}</td></ng-container>
        <ng-container matColumnDef="found"><th mat-header-cell *matHeaderCellDef>Found</th><td mat-cell *matCellDef="let r">{{ r.jobsFound }}</td></ng-container>
        <ng-container matColumnDef="new"><th mat-header-cell *matHeaderCellDef>New</th><td mat-cell *matCellDef="let r">{{ r.newJobs }}</td></ng-container>
        <ng-container matColumnDef="matched"><th mat-header-cell *matHeaderCellDef>Matched</th><td mat-cell *matCellDef="let r">{{ r.matchedJobs }}</td></ng-container>
        <ng-container matColumnDef="dups"><th mat-header-cell *matHeaderCellDef>Duplicates</th><td mat-cell *matCellDef="let r">{{ r.duplicates }}</td></ng-container>
        <ng-container matColumnDef="fail"><th mat-header-cell *matHeaderCellDef>Failures</th><td mat-cell *matCellDef="let r">{{ r.failures }}</td></ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr><tr mat-row *matRowDef="let r; columns: cols"></tr>
      </table>
      @if (!filteredRows().length) {
        <p class="muted" style="margin-top:12px">{{ isWorkday() ? 'No Workday scheduler runs recorded yet.' : 'No 1-hour scheduler runs recorded yet.' }}</p>
      }
    </mat-card-content></mat-card>
    <mat-card><mat-card-header><mat-card-title>Execution errors</mat-card-title></mat-card-header><mat-card-content>
      <mat-accordion>
        @for (r of withLogs(); track r.id) {
          <mat-expansion-panel><mat-expansion-panel-header>{{ r.startedAt | date:'short' }} · {{ r.status }} · {{ r.failures }} failed</mat-expansion-panel-header>
            <pre class="log">{{ errorLog(r.log) }}</pre></mat-expansion-panel>
        }
      </mat-accordion>
      @if (!withLogs().length) { <p class="muted">No failed companies logged.</p> }
    </mat-card-content></mat-card>

    @if (dialogBox(); as box) {
      <div class="jp-modal-backdrop" (click)="closeDialog()">
        <div class="jp-modal-box" (click)="$event.stopPropagation()">
          <div class="jp-modal-head">
            <span class="jp-modal-icon" [class]="box.kind">
              <mat-icon>{{ box.kind === 'success' ? 'check_circle' : box.kind === 'error' ? 'error_outline' : 'delete_sweep' }}</mat-icon>
            </span>
            <h3 class="jp-modal-title">{{ box.title }}</h3>
          </div>
          <p class="jp-modal-body">{{ box.message }}</p>
          <div class="jp-modal-actions">
            @if (box.kind === 'confirm') {
              <button mat-stroked-button [disabled]="deletingLogs()" (click)="closeDialog()">Cancel</button>
              <button mat-flat-button color="warn" [disabled]="deletingLogs()" (click)="confirmDeleteLogs()">
                {{ deletingLogs() ? 'Deleting…' : 'OK' }}
              </button>
            } @else {
              <button mat-flat-button color="primary" (click)="closeDialog()">OK</button>
            }
          </div>
        </div>
      </div>
    }
  </div>`
})
export class SchedulerComponent implements OnInit, OnDestroy {
  private api = inject(ApiService); private bar = inject(MatSnackBar); private route = inject(ActivatedRoute);
  mode = signal<'hourly' | 'workday'>(this.route.snapshot.data['mode'] === 'workday' ? 'workday' : 'hourly');
  isWorkday = () => this.mode() === 'workday';
  setMode(next: 'hourly' | 'workday') { this.mode.set(next); }
  rows = signal<Run[]>([]);
  filteredRows = computed(() => {
    const workday = this.isWorkday();
    return this.rows().filter(r => {
      const isWorkdayRun = (r.triggerType || '').toLowerCase().includes('workday');
      return workday ? isWorkdayRun : !isWorkdayRun;
    });
  });
  stopping = signal(false);
  deletingLogs = signal(false);
  lastTriggeredUrl = signal<string | null>(null);
  dialogBox = signal<{ kind: 'confirm' | 'success' | 'error'; title: string; message: string } | null>(null);
  cols = ['started', 'trigger', 'status', 'companies', 'found', 'new', 'matched', 'dups', 'fail'];
  private timer?: ReturnType<typeof setInterval>;
  running = () => this.rows().some(r => r.status === 'RUNNING');
  withLogs = () => this.filteredRows().filter(r => this.errorLog(r.log).length > 0);
  errorLog(raw?: string): string {
    if (!raw) return '';
    return raw.split(/\r?\n/)
      .filter(line => line.includes('[PULL FAIL]') || line.includes('[DISCOVERY ERROR]') || line.includes('[COMPANY DISABLED]'))
      .map(line => {
        const lower = line.toLowerCase();
        const htmlIdx = lower.indexOf('<!doctype') >= 0 ? lower.indexOf('<!doctype') : lower.indexOf('<html');
        let clean = htmlIdx >= 0 ? line.substring(0, htmlIdx).trim() : line.trim();
        const stackIdx = clean.indexOf(' at ');
        if (stackIdx > 0 && clean.includes('(')) clean = clean.substring(0, stackIdx).trim();
        clean = clean.replace(/[:",\s]+$/, '').trim();
        return clean.length > 260 ? clean.substring(0, 260) : clean;
      })
      .filter(Boolean)
      .join('\n');
  }
  ngOnInit() { this.load(); this.timer = setInterval(() => this.load(), 5000); }
  ngOnDestroy() { clearInterval(this.timer); }
  load() { this.api.runs().subscribe(r => this.rows.set(r)); }
  trigger(scope?: 'non-workday' | 'workday') {
    const url = this.api.triggerUrl(scope);
    this.lastTriggeredUrl.set(url);
    const label = scope === 'workday'
      ? `Workday discovery started (${url})`
      : scope === 'non-workday'
        ? `Normal (non-Workday) discovery started (${url})`
        : `Discovery started (${url})`;
    this.api.trigger(scope).subscribe({
      next: () => { this.bar.open(label, undefined, { duration: 3500 }); setTimeout(() => this.load(), 800); },
      error: (err) => this.bar.open(err?.error?.error || 'Failed to start discovery', 'OK', { duration: 4000 })
    });
  }
  stop() {
    this.stopping.set(true);
    this.api.stopRun().subscribe({
      next: () => {
        this.stopping.set(false);
        this.bar.open('Stopping active run…', undefined, { duration: 2500 });
        setTimeout(() => this.load(), 1000);
      },
      error: () => {
        this.stopping.set(false);
        this.bar.open('Failed to stop run', 'OK', { duration: 3000 });
      }
    });
  }
  askDeleteLogs() {
    if (this.deletingLogs() || this.running()) return;
    this.dialogBox.set({
      kind: 'confirm',
      title: 'Delete Scheduler Logs',
      message: 'Delete all scheduler execution history and error logs? Discovered jobs, companies, profile, and resume data will not be affected.'
    });
  }
  closeDialog() {
    if (this.deletingLogs()) return;
    this.dialogBox.set(null);
  }
  confirmDeleteLogs() {
    if (this.deletingLogs()) return;
    this.deletingLogs.set(true);
    this.api.deleteRuns().subscribe({
      next: () => {
        this.deletingLogs.set(false);
        this.rows.set([]);
        this.dialogBox.set({
          kind: 'success',
          title: 'Scheduler Logs Deleted',
          message: 'All scheduler execution history and error logs have been cleared.'
        });
        this.load();
      },
      error: err => {
        this.deletingLogs.set(false);
        const msg = err?.status === 404
          ? 'Backend endpoint DELETE /api/runs returned 404. Restart your local backend (or deploy Job-Portal-Backend) first.'
          : (err?.error?.error || err?.error?.message || 'Failed to delete scheduler logs.');
        this.dialogBox.set({
          kind: 'error',
          title: 'Delete Failed',
          message: msg
        });
      }
    });
  }
}
