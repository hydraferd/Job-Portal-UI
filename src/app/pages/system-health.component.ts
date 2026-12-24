import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { environment } from '../../environments/environment';
import { ApiService, HealthMonitorSnapshot } from '../api.service';

@Component({
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatCardModule, MatIconModule, MatProgressBarModule],
  styles: [`
    .health-page { display: flex; flex-direction: column; gap: 16px; }
    .hero-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
    .hero-title { margin: 0; font-size: 20px; font-weight: 600; color: var(--jp-text, #0f172a); display: flex; align-items: center; gap: 10px; }
    .hero-sub { margin: 4px 0 0; font-size: 13px; color: var(--jp-muted, #64748b); }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

    .pill { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; }
    .pill-up { background: rgba(16, 185, 129, 0.16); color: #10b981; }
    .pill-warn { background: rgba(245, 158, 11, 0.16); color: #f59e0b; }
    .pill-down { background: rgba(239, 68, 68, 0.16); color: #ef4444; }

    .tier-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
    .tier-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
    .tier-title { margin: 0; font-size: 16px; font-weight: 600; color: var(--jp-text, #0f172a); display: flex; align-items: center; gap: 8px; }

    .kv-list { display: flex; flex-direction: column; gap: 8px; }
    .kv-row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 13px; padding-bottom: 6px; border-bottom: 1px solid var(--jp-border, #e2e8f0); }
    .kv-row:last-child { border-bottom: none; padding-bottom: 0; }
    .kv-k { color: var(--jp-muted, #64748b); font-weight: 500; }
    .kv-v { color: var(--jp-text, #0f172a); font-weight: 600; text-align: right; word-break: break-word; font-variant-numeric: tabular-nums; }

    .gauge-block { margin-top: 12px; padding: 12px 14px; border-radius: 10px; background: var(--jp-surface-subtle, #f8fafc); border: 1px solid var(--jp-border, #e2e8f0); }
    .gauge-head { display: flex; justify-content: space-between; align-items: baseline; font-size: 12.5px; margin-bottom: 6px; }
    .gauge-label { font-weight: 600; color: var(--jp-text-secondary, #475569); }
    .gauge-nums { font-weight: 600; color: var(--jp-text, #0f172a); font-variant-numeric: tabular-nums; }

    .alert-banner { padding: 12px 16px; border-radius: 12px; border: 1px solid rgba(245, 158, 11, 0.4); background: rgba(245, 158, 11, 0.10); color: var(--jp-text, #0f172a); font-size: 13px; display: flex; flex-direction: column; gap: 4px; }
    .active-auto { background: var(--jp-primary-soft, #e0e7ff) !important; color: var(--jp-primary-soft-text, #312e81) !important; border-color: var(--jp-primary, #6366f1) !important; }
  `],
  template: `
  <div class="page health-page">
    <mat-card>
      <mat-card-content>
        <div class="hero-row">
          <div>
            <h2 class="hero-title">
              System Health & Live Telemetry
              @if (snap(); as d) {
                <span [class]="'pill ' + (d.status === 'UP' ? 'pill-up' : 'pill-down')">
                  {{ d.status === 'UP' ? 'ALL TIERS UP' : 'DEGRADED' }}
                </span>
              } @else if (fetchError()) {
                <span class="pill pill-down">BACKEND UNREACHABLE</span>
              }
            </h2>
            <p class="hero-sub">
              Real-time metrics across UI client, Spring Boot JVM / container, and Aiven PostgreSQL.
              @if (lastChecked()) { · Updated {{ lastChecked() | date:'mediumTime' }} }
            </p>
          </div>
          <div class="actions">
            <button mat-stroked-button [class.active-auto]="autoRefresh()" (click)="toggleAuto()">
              <mat-icon>{{ autoRefresh() ? 'pause_circle' : 'autorenew' }}</mat-icon>
              {{ autoRefresh() ? 'Auto-refresh: ON (10s)' : 'Auto-refresh: OFF' }}
            </button>
            <button mat-flat-button color="primary" [disabled]="loading()" (click)="refresh()">
              <mat-icon>refresh</mat-icon>
              {{ loading() ? 'Checking…' : 'Refresh Now' }}
            </button>
          </div>
        </div>
      </mat-card-content>
    </mat-card>

    @if (loading() && !snap()) {
      <mat-progress-bar mode="indeterminate" />
    }

    @if (fetchError(); as err) {
      <mat-card>
        <mat-card-content>
          <p style="margin:0;color:#ef4444;font-weight:600">Backend unreachable: {{ err }}</p>
          <p class="muted" style="margin:6px 0 0">Target API: <b>{{ apiUrl }}</b></p>
        </mat-card-content>
      </mat-card>
    }

    @if (snap(); as d) {
      @if (activeAlerts(d).length) {
        <div class="alert-banner">
          <b>Active Warnings ({{ activeAlerts(d).length }})</b>
          @for (w of activeAlerts(d); track w) {
            <span>• {{ w }}</span>
          }
        </div>
      }
    }

    <div class="tier-grid">
      <!-- TIER 1: FRONTEND / UI -->
      <mat-card>
        <mat-card-content>
          <div class="tier-head">
            <h3 class="tier-title"><mat-icon>web</mat-icon> UI Client Tier</h3>
            <span [class]="'pill ' + (browserOnline() ? 'pill-up' : 'pill-down')">
              {{ browserOnline() ? 'ONLINE' : 'OFFLINE' }}
            </span>
          </div>
          <div class="kv-list">
            <div class="kv-row"><span class="kv-k">UI Origin / Host</span><span class="kv-v">{{ uiOrigin() }} ({{ uiHostLabel() }})</span></div>
            <div class="kv-row"><span class="kv-k">Build Mode</span><span class="kv-v">{{ prodMode ? 'Production' : 'Development' }}</span></div>
            <div class="kv-row"><span class="kv-k">Cloud Backend URL</span>
              <span class="kv-v"><a [href]="apiUrl + '/actuator/health'" target="_blank" rel="noopener">{{ apiUrl }}</a></span>
            </div>
            <div class="kv-row"><span class="kv-k">Round-Trip API Ping</span><span class="kv-v">{{ pingLabel() }}</span></div>
            <div class="kv-row"><span class="kv-k">Server Snapshot Cost</span><span class="kv-v">{{ snap()?.collectionTimeMs ?? '—' }} ms</span></div>
            <div class="kv-row"><span class="kv-k">Browser JS Heap</span><span class="kv-v">{{ browserHeapText() }}</span></div>
            <div class="kv-row"><span class="kv-k">Viewport / Theme</span><span class="kv-v">{{ viewportText() }} · {{ activeTheme() }}</span></div>
          </div>
        </mat-card-content>
      </mat-card>

      @if (snap(); as d) {
        <!-- TIER 2: BACKEND, JVM & RENDER CLOUD -->
        <mat-card>
          <mat-card-content>
            <div class="tier-head">
              <h3 class="tier-title"><mat-icon>dns</mat-icon> Backend & Render Tier</h3>
              <span [class]="'pill ' + (d.backend.status === 'UP' ? 'pill-up' : 'pill-down')">{{ d.backend.status }}</span>
            </div>
            <div class="kv-list">
              <div class="kv-row"><span class="kv-k">Host Mode</span><span class="kv-v">{{ d.render?.environment === 'RENDER_CLOUD' ? 'Render Cloud' : 'Local / Self-Hosted' }}</span></div>
              @if (d.render?.plan || d.render?.region) {
                <div class="kv-row"><span class="kv-k">Render Plan / Region</span><span class="kv-v">{{ d.render?.plan || '—' }} · {{ d.render?.region || '—' }}</span></div>
              }
              @if (d.render?.latestDeployStatus) {
                <div class="kv-row"><span class="kv-k">Latest Deploy</span><span class="kv-v">{{ d.render?.latestDeployStatus }}</span></div>
              }
              @if (d.render?.gitCommit) {
                <div class="kv-row"><span class="kv-k">Git Commit</span><span class="kv-v">{{ d.render?.gitBranch || 'main' }} &#64; {{ d.render?.gitCommit }}</span></div>
              }
              <div class="kv-row"><span class="kv-k">Uptime</span><span class="kv-v">{{ formatUptime(d.backend.uptimeMs) }}</span></div>
              <div class="kv-row"><span class="kv-k">Java / Profile</span><span class="kv-v">Java {{ d.backend.javaVersion }} ({{ d.backend.profiles.join(', ') }})</span></div>
              <div class="kv-row"><span class="kv-k">CPU Cores</span><span class="kv-v">{{ d.cpu.availableProcessors }}</span></div>
              <div class="kv-row"><span class="kv-k">JVM Process / System CPU</span><span class="kv-v">{{ fmtCpu(d.cpu.processCpuPct) }} / {{ fmtCpu(d.cpu.systemCpuPct) }}</span></div>
              <div class="kv-row"><span class="kv-k">JVM Threads (Live / Peak)</span><span class="kv-v">{{ d.cpu.liveThreads }} / {{ d.cpu.peakThreads }}</span></div>
              <div class="kv-row"><span class="kv-k">GC Pauses (Total)</span><span class="kv-v">{{ d.memory.gcCount }} runs ({{ d.memory.gcTimeMs }} ms)</span></div>
            </div>

            <div class="gauge-block">
              <div class="gauge-head">
                <span class="gauge-label">JVM Heap Memory</span>
                <span class="gauge-nums">{{ d.memory.heapUsedMb }} / {{ d.memory.heapMaxMb }} MB ({{ d.memory.heapUsagePct }}%)</span>
              </div>
              <mat-progress-bar mode="determinate" [value]="d.memory.heapUsagePct" />
              <div class="muted" style="font-size:11.5px;margin-top:6px">
                Committed: {{ d.memory.heapCommittedMb }} MB · Non-Heap (Metaspace): {{ d.memory.nonHeapUsedMb }} MB
                @if (d.memory.systemTotalMb > 0) {
                  · Container/Host RAM: {{ d.memory.systemFreeMb }} MB free / {{ d.memory.systemTotalMb }} MB total
                }
              </div>
            </div>
            @if (!d.render?.apiConfigured) {
              <p class="muted" style="font-size:11.5px;margin:8px 0 0">Tip: Set <b>RENDER_API_KEY</b> in Render env vars to also show live Render plan, region, and deploy status.</p>
            }
          </mat-card-content>
        </mat-card>

        <!-- TIER 3: DATABASE (AIVEN POSTGRESQL) -->
        <mat-card>
          <mat-card-content>
            <div class="tier-head">
              <h3 class="tier-title"><mat-icon>storage</mat-icon> Database Tier (Aiven)</h3>
              <span [class]="'pill ' + (d.database.status === 'UP' ? 'pill-up' : 'pill-down')">{{ d.database.status }}</span>
            </div>
            <div class="kv-list">
              <div class="kv-row"><span class="kv-k">Query Ping (SELECT 1)</span><span class="kv-v">{{ d.database.latencyMs ?? '—' }} ms</span></div>
              <div class="kv-row"><span class="kv-k">Engine</span><span class="kv-v">{{ shortProduct(d.database.product) }}</span></div>
              <div class="kv-row"><span class="kv-k">Host / Schema</span><span class="kv-v">{{ d.database.endpoint || '—' }}</span></div>
              <div class="kv-row"><span class="kv-k">Database Size / Cache Hit</span>
                <span class="kv-v">{{ d.database.sizeMb !== null && d.database.sizeMb !== undefined ? d.database.sizeMb + ' MB' : '—' }} · {{ d.database.cacheHitPct !== null && d.database.cacheHitPct !== undefined ? d.database.cacheHitPct + '% hit' : '—' }}</span>
              </div>
              <div class="kv-row"><span class="kv-k">DB Connections (Server)</span>
                <span class="kv-v">{{ d.database.dbConnectionsUsed ?? '—' }} / {{ d.database.dbConnectionsMax ?? '—' }}</span>
              </div>
              <div class="kv-row"><span class="kv-k">Stored Records</span><span class="kv-v">{{ d.database.jobsCount ?? 0 }} jobs · {{ d.database.companiesCount ?? 0 }} companies</span></div>
              @if (d.database.flywayVersion) {
                <div class="kv-row"><span class="kv-k">Schema Migration</span><span class="kv-v">{{ d.database.flywayVersion }}</span></div>
              }
              @if (tableSizeEntries(d).length) {
                <div class="kv-row"><span class="kv-k">Top Tables</span><span class="kv-v">{{ tableSizeSummary(d) }}</span></div>
              }
            </div>

            @if (d.database.poolMax) {
              <div class="gauge-block">
                <div class="gauge-head">
                  <span class="gauge-label">Hikari Connection Pool</span>
                  <span class="gauge-nums">{{ d.database.poolActive ?? 0 }} active / {{ d.database.poolIdle ?? 0 }} idle / {{ d.database.poolMax }} max</span>
                </div>
                <mat-progress-bar mode="determinate" [value]="pct(d.database.poolActive ?? 0, d.database.poolMax)" />
                @if ((d.database.poolWaiting ?? 0) > 0) {
                  <div class="muted" style="font-size:11.5px;margin-top:6px;color:#f59e0b !important">
                    Threads waiting for connection: {{ d.database.poolWaiting }}
                  </div>
                }
              </div>
            }
            @if (d.database.dbConnectionsMax) {
              <div class="gauge-block">
                <div class="gauge-head">
                  <span class="gauge-label">Aiven Server Connections</span>
                  <span class="gauge-nums">{{ d.database.dbConnectionsUsed ?? 0 }} / {{ d.database.dbConnectionsMax }} ({{ pct(d.database.dbConnectionsUsed ?? 0, d.database.dbConnectionsMax) }}%)</span>
                </div>
                <mat-progress-bar mode="determinate" [value]="pct(d.database.dbConnectionsUsed ?? 0, d.database.dbConnectionsMax)" />
              </div>
            }

            @if (d.database.error) {
              <p style="margin:10px 0 0;color:#ef4444;font-size:12.5px">{{ d.database.error }}</p>
            }
          </mat-card-content>
        </mat-card>
      }
    </div>

    @if (snap(); as d) {
      <!-- SCHEDULER & INTEGRATIONS -->
      <div class="tier-grid">
        <mat-card>
          <mat-card-content>
            <div class="tier-head">
              <h3 class="tier-title"><mat-icon>schedule</mat-icon> Scheduler & Workers</h3>
              <span [class]="'pill ' + (d.scheduler.running ? 'pill-warn' : (d.scheduler.enabled ? 'pill-up' : 'pill-down'))">
                {{ d.scheduler.running ? 'RUNNING NOW' : (d.scheduler.enabled ? 'ENABLED' : 'PAUSED') }}
              </span>
            </div>
            <div class="kv-list">
              <div class="kv-row"><span class="kv-k">Cron Schedule</span><span class="kv-v">{{ d.scheduler.cron || '—' }} ({{ d.scheduler.zone || 'UTC' }})</span></div>
              <div class="kv-row"><span class="kv-k">Concurrency Limits</span><span class="kv-v">{{ d.scheduler.maxConcurrentCompanies }} total · {{ d.scheduler.workdayConcurrency }} Workday</span></div>
              <div class="kv-row"><span class="kv-k">Last Run Status</span><span class="kv-v">{{ d.scheduler.lastRun?.status || 'NONE' }}</span></div>
              <div class="kv-row"><span class="kv-k">Last Run Summary</span>
                <span class="kv-v">
                  @if (d.scheduler.lastRun; as lr) {
                    {{ lr.companiesScanned }} scanned · +{{ lr.newJobs }} new · {{ lr.matchedJobs }} matched · {{ lr.failures }} failed
                  } @else { — }
                </span>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-content>
            <div class="tier-head">
              <h3 class="tier-title"><mat-icon>hub</mat-icon> Alert & PDF Services</h3>
              <span [class]="'pill ' + (d.integrations.emailEnabled ? 'pill-up' : 'pill-warn')">
                {{ d.integrations.emailTransport }}
              </span>
            </div>
            <div class="kv-list">
              <div class="kv-row"><span class="kv-k">Email Alerts</span><span class="kv-v">{{ d.integrations.emailEnabled ? 'Enabled' : 'Disabled' }}</span></div>
              <div class="kv-row"><span class="kv-k">HTTPS Email API Key</span><span class="kv-v">{{ d.integrations.emailConfigured ? 'Configured' : 'Not set (SMTP fallback)' }}</span></div>
              <div class="kv-row"><span class="kv-k">Alert Recipient</span><span class="kv-v">{{ d.integrations.emailRecipient || 'Not set' }}</span></div>
              <div class="kv-row"><span class="kv-k">LaTeX PDF Compiler (pdflatex)</span>
                <span class="kv-v">{{ d.integrations.pdfCompilerAvailable ? 'Available' : 'Not detected on host' }}</span>
              </div>
            </div>
            <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center">
              <button mat-stroked-button color="primary" [disabled]="testingEmail()" (click)="sendTestEmail()">
                <mat-icon>mark_email_read</mat-icon>
                {{ testingEmail() ? 'Sending Test Email…' : 'Send Test Email (Resend)' }}
              </button>
            </div>
            @if (testEmailResult(); as tr) {
              <p [style.color]="tr.ok ? '#10b981' : '#ef4444'" style="margin:8px 0 0;font-size:12.5px;font-weight:500">
                {{ tr.message }}
              </p>
            }
          </mat-card-content>
        </mat-card>
      </div>
    }
  </div>`
})
export class SystemHealthComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  readonly apiUrl = environment.apiBaseUrl;
  readonly prodMode = environment.production;

  snap = signal<HealthMonitorSnapshot | null>(null);
  loading = signal(true);
  autoRefresh = signal(true);
  testingEmail = signal(false);
  testEmailResult = signal<{ ok: boolean; message: string } | null>(null);
  fetchError = signal<string | null>(null);
  clientLatencyMs = signal<number | null>(null);
  lastChecked = signal<Date | null>(null);
  private timer?: ReturnType<typeof setInterval>;
  private readonly onVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.stopTimer();
    } else if (this.autoRefresh()) {
      this.refresh();
      this.startTimer();
    }
  };

  ngOnInit() {
    this.refresh();
    this.startTimer();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  ngOnDestroy() {
    this.stopTimer();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  toggleAuto() {
    const next = !this.autoRefresh();
    this.autoRefresh.set(next);
    if (next && (typeof document === 'undefined' || !document.hidden)) this.startTimer();
    else this.stopTimer();
  }

  sendTestEmail() {
    if (this.testingEmail()) return;
    this.testingEmail.set(true);
    this.testEmailResult.set(null);
    this.api.sendTestEmail().subscribe({
      next: res => {
        this.testingEmail.set(false);
        this.testEmailResult.set({ ok: !!res.ok, message: res.message || (res.ok ? 'Test email sent!' : 'Failed to send test email') });
      },
      error: err => {
        this.testingEmail.set(false);
        this.testEmailResult.set({ ok: false, message: err?.error?.error || err?.message || 'Failed to call test-email endpoint' });
      }
    });
  }

  refresh() {
    this.loading.set(true);
    const t0 = performance.now();
    this.api.healthMonitor().subscribe({
      next: res => {
        this.clientLatencyMs.set(Math.max(1, Math.round(performance.now() - t0)));
        this.snap.set(res);
        this.fetchError.set(null);
        this.lastChecked.set(new Date());
        this.loading.set(false);
      },
      error: err => {
        this.clientLatencyMs.set(null);
        const detail = err?.error?.error || err?.message || 'HTTP request failed';
        this.fetchError.set(err?.status === 404
          ? `Endpoint /api/health-monitor not found (404) — push & deploy Job-Portal-Backend to Render first. (${detail})`
          : detail);
        this.loading.set(false);
      }
    });
  }

  private startTimer() {
    if (this.timer) return;
    this.timer = setInterval(() => {
      if (this.autoRefresh() && (typeof document === 'undefined' || !document.hidden)) {
        this.refresh();
      }
    }, 10000);
  }

  private stopTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  browserOnline(): boolean {
    return typeof navigator === 'undefined' ? true : navigator.onLine;
  }

  activeTheme(): string {
    if (typeof document === 'undefined') return 'Light';
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'Dark Mode' : 'Light Mode';
  }

  browserHeapText(): string {
    const mem = (typeof performance !== 'undefined' ? (performance as unknown as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory : undefined);
    if (!mem) return 'Not exposed by browser';
    const used = Math.round(mem.usedJSHeapSize / (1024 * 1024));
    const limit = Math.round(mem.jsHeapSizeLimit / (1024 * 1024));
    return `${used} / ${limit} MB`;
  }

  formatUptime(ms: number): string {
    const sec = Math.floor(ms / 1000);
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (d > 0) return `${d}d ${h}h ${m}m`;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    return `${m}m ${s}s`;
  }

  fmtCpu(val: number | null): string {
    return val === null || val === undefined ? 'N/A' : `${val}%`;
  }

  shortProduct(p?: string): string {
    if (!p) return '—';
    return p.length > 36 ? p.substring(0, 36) : p;
  }

  uiOrigin(): string {
    return typeof window === 'undefined' ? '—' : window.location.origin;
  }

  uiHostLabel(): string {
    if (typeof window === 'undefined') return 'Browser';
    const h = window.location.hostname;
    if (h.includes('netlify')) return 'Netlify Prod';
    if (h === 'localhost' || h === '127.0.0.1') return 'Local';
    return 'Cloud';
  }

  pingLabel(): string {
    const ms = this.clientLatencyMs();
    if (ms === null) return '—';
    if (ms >= 3000) return `${ms} ms (Cold Start / Slow)`;
    if (ms >= 1000) return `${ms} ms (Warm)`;
    return `${ms} ms (Fast)`;
  }

  activeAlerts(d: HealthMonitorSnapshot): string[] {
    const alerts: string[] = [];
    if (d.database.status !== 'UP') alerts.push('Database is DOWN or unreachable.');
    if (d.memory.heapUsagePct >= 85) alerts.push(`High JVM heap usage (${d.memory.heapUsagePct}%) — close to container limit.`);
    if ((d.database.poolWaiting ?? 0) > 0) alerts.push(`${d.database.poolWaiting} thread(s) waiting for a Hikari DB connection.`);
    if (d.database.dbConnectionsMax && this.pct(d.database.dbConnectionsUsed ?? 0, d.database.dbConnectionsMax) >= 80) {
      alerts.push(`Aiven PostgreSQL connections at ${d.database.dbConnectionsUsed}/${d.database.dbConnectionsMax}.`);
    }
    if (d.integrations.emailEnabled && d.integrations.emailTransport === 'UNCONFIGURED') {
      alerts.push('Email alerts enabled but RESEND_API_KEY is missing on this host.');
    }
    return alerts;
  }

  viewportText(): string {
    return typeof window === 'undefined' ? '—' : `${window.innerWidth}×${window.innerHeight}`;
  }

  tableSizeEntries(d: HealthMonitorSnapshot): [string, number][] {
    return d.database.tableSizesMb ? Object.entries(d.database.tableSizesMb) : [];
  }

  tableSizeSummary(d: HealthMonitorSnapshot): string {
    return this.tableSizeEntries(d)
      .slice(0, 3)
      .map(([name, mb]) => `${name}: ${mb} MB`)
      .join(' · ');
  }

  pct(part: number, total: number): number {
    return total > 0 ? Math.min(100, Math.round((part * 100) / total)) : 0;
  }
}
