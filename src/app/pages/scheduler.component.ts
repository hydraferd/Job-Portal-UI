import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService, Run } from '../api.service';

@Component({
  standalone: true,
  imports: [DatePipe, MatCardModule, MatTableModule, MatButtonModule, MatExpansionModule],
  template: `
  <div class="page">
    <mat-card><mat-card-content class="row">
      <button mat-flat-button [disabled]="running()" (click)="trigger()">{{ running() ? 'Running…' : 'Run all companies now' }}</button>
      @if (running()) {
        <button mat-stroked-button color="warn" [disabled]="stopping()" (click)="stop()">{{ stopping() ? 'Stopping…' : 'Stop run' }}</button>
      }
      <span class="muted">Discovery runs up to 3 companies concurrently with staggered starts. Automatic discovery follows APP_SCHEDULER_CRON (default every 2 hours, UTC); execution logs show only failed companies and their exact error message.</span>
    </mat-card-content></mat-card>
    <mat-card><mat-card-header><mat-card-title>Execution history</mat-card-title></mat-card-header><mat-card-content class="scroll">
      <table mat-table [dataSource]="rows()" class="full">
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
  </div>`
})
export class SchedulerComponent implements OnInit, OnDestroy {
  private api = inject(ApiService); private bar = inject(MatSnackBar);
  rows = signal<Run[]>([]);
  stopping = signal(false);
  cols = ['started', 'trigger', 'status', 'companies', 'found', 'new', 'matched', 'dups', 'fail'];
  private timer?: ReturnType<typeof setInterval>;
  running = () => this.rows().some(r => r.status === 'RUNNING');
  withLogs = () => this.rows().filter(r => this.errorLog(r.log).length > 0);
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
  trigger() {
    this.api.trigger().subscribe({
      next: () => { this.bar.open('Discovery started', undefined, { duration: 2000 }); setTimeout(() => this.load(), 800); },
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
}
