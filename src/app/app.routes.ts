import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard.component';
import { JobsComponent } from './pages/jobs.component';
import { CompaniesComponent } from './pages/companies.component';
import { ProfileComponent } from './pages/profile.component';
import { SchedulerComponent } from './pages/scheduler.component';
import { KeywordsComponent } from './pages/keywords.component';
import { UsaGccComponent } from './pages/usa-gcc.component';
import { ResumeAtsComponent } from './pages/resume-ats.component';
import { SystemHealthComponent } from './pages/system-health.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'new-today', component: JobsComponent, data: { applied: false, newToday: true } },
  { path: 'jobs', component: JobsComponent, data: { applied: false } },
  { path: 'saved', component: JobsComponent, data: { applied: false, saved: true } },
  { path: 'usa-gcc', component: UsaGccComponent, data: { mode: 'usa-gcc' } },
  { path: 'global-mnc', component: UsaGccComponent, data: { mode: 'global-mnc' } },
  { path: 'applied', component: JobsComponent, data: { applied: true } },
  { path: 'companies', component: CompaniesComponent },
  { path: 'profile', component: ProfileComponent },
  { path: 'profile-keywords', component: KeywordsComponent },
  { path: 'resume', component: ResumeAtsComponent },
  { path: 'scheduler', component: SchedulerComponent, data: { mode: 'hourly' } },
  { path: 'scheduler-workday', component: SchedulerComponent, data: { mode: 'workday' } },
  { path: 'health', component: SystemHealthComponent },
  { path: '**', redirectTo: 'dashboard' }
];
