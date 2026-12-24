import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatSidenavModule, MatListModule, MatIconModule, MatButtonModule],
  template: `
  <mat-sidenav-container class="app-shell">
    <mat-sidenav #nav [mode]="mobile() ? 'over' : 'side'" [opened]="!mobile()" [fixedInViewport]="true">
      <mat-nav-list style="width:220px">
        @for (l of links; track l.path) {
          <a mat-list-item [routerLink]="l.path" routerLinkActive="active" (click)="mobile() && nav.close()">
            <mat-icon matListItemIcon>{{ l.icon }}</mat-icon><span matListItemTitle>{{ l.label }}</span>
          </a>
        }
      </mat-nav-list>
    </mat-sidenav>
    <mat-sidenav-content>
      <mat-toolbar color="primary">
        @if (mobile()) { <button mat-icon-button (click)="nav.toggle()"><mat-icon>menu</mat-icon></button> }
        <span>Job Portal</span>
        <span style="flex:1"></span>
        <button mat-icon-button (click)="toggleTheme()" [attr.aria-label]="dark() ? 'Switch to light mode' : 'Switch to dark mode'" [title]="dark() ? 'Switch to light mode' : 'Switch to dark mode'">
          <mat-icon>{{ dark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
        </button>
      </mat-toolbar>
      <router-outlet />
    </mat-sidenav-content>
  </mat-sidenav-container>`,
  styles: ['.active { background: rgba(63,81,181,.12); }']
})
export class AppComponent {
  mobile = toSignal(inject(BreakpointObserver).observe('(max-width: 800px)').pipe(map(r => r.matches)), { initialValue: false });
  dark = signal(this.initialDark());

  constructor() {
    this.applyTheme(this.dark());
  }

  private initialDark(): boolean {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('jp-theme') : null;
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  }

  private applyTheme(isDark: boolean) {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    }
  }

  toggleTheme() {
    const next = !this.dark();
    this.dark.set(next);
    this.applyTheme(next);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('jp-theme', next ? 'dark' : 'light');
    }
  }
  links = [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/new-today', label: 'New Today', icon: 'fiber_new' },
    { path: '/jobs', label: 'Jobs', icon: 'work' },
    { path: '/saved', label: 'Saved Jobs', icon: 'bookmark' },
    { path: '/usa-gcc', label: 'USA GCCs in India', icon: 'apartment' },
    { path: '/global-mnc', label: 'Global & India MNCs', icon: 'public' },
    { path: '/applied', label: 'Applied Jobs', icon: 'task_alt' },
    { path: '/companies', label: 'Companies', icon: 'business' },
    { path: '/profile', label: 'Profile', icon: 'person' },
    { path: '/profile-keywords', label: 'Profile Keywords', icon: 'sell' },
    { path: '/resume', label: 'Resume & ATS', icon: 'description' },
    { path: '/scheduler', label: 'Scheduler & Logs', icon: 'schedule' },
    { path: '/health', label: 'System Health', icon: 'monitor_heart' }
  ];
}
