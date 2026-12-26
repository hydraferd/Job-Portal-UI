import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';

export interface Company { id?: number; name: string; platform: string; boardToken?: string; careersUrl?: string; enabled: boolean; favorite?: boolean; lastSyncAt?: string; openings?: number; category?: string; hqCountry?: string; syncStatus?: string; disabledReason?: string; }
export interface Job { id: number; company: Company; title: string; location: string; url: string; postedAt?: string; discoveredAt: string; matchScore: number; matched: boolean; applied: boolean; appliedAt?: string; saved?: boolean; hidden?: boolean; experienceText?: string; minExperienceYears?: number | null; maxExperienceYears?: number | null; extractedSkills?: string; preferredSkills?: string; education?: string; seniority?: string; matchedSkills?: string[]; missingSkills?: string[]; resumeAtsScore?: number | null; }
export interface ResumeStatus { fullName: string; hasResume: boolean; hasTex?: boolean; texFileName?: string; pdfFileName?: string; skillCount: number; extractedSkills: string; }
export interface AtsJobRow { jobId: number; companyName: string; companyCategory?: string; profileMatched?: boolean; title: string; location: string; url: string; sortDate?: string; profileScore: number; atsScore: number; skillsScore: number; titleScore: number; experienceScore: number; sectionScore: number; matchedKeywords: string[]; missingKeywords: string[]; }
export interface AtsDashboard { hasResume: boolean; totalJobsAnalyzed: number; matchedJobsCount: number; averageAtsScore: number; matchedAverageAtsScore: number; bestAtsScore: number; highMatchJobs: number; resumeSkillCount: number; readinessLabel: string; scoreDistribution: { label: string; count: number }[]; topMissingKeywords: { keyword: string; jobCount: number }[]; categoryBreakdown: { category: string; jobCount: number; avgAtsScore: number }[]; matchedRankings: AtsJobRow[]; allRankings: AtsJobRow[]; }
export interface CategoryCompanyCount { id: number; name: string; hqCountry?: string; totalJobs: number; matchedJobs: number; }
export interface CategorySummary { category: string; totalJobs: number; matchedJobs: number; companies: CategoryCompanyCount[]; }
export interface ThirdPartyJob { id: number; portalName: string; companyName: string; title: string; location: string; url: string; postedAt?: string; discoveredAt: string; matchScore: number; matched: boolean; applied: boolean; appliedAt?: string; }
export interface ThirdPartySummary { totalRecent: number; matchedRecent: number; portals: string[]; syncing: boolean; }
export interface ThirdPartySyncResult { fetched: number; saved: number; matched: number; totalRecent: number; matchedRecent: number; errors: string[]; }
export interface Page<T> { content: T[]; totalElements: number; }
export interface Run { id: number; triggerType: string; startedAt: string; finishedAt?: string; status: string; companiesScanned: number; jobsFound: number; newJobs: number; matchedJobs: number; duplicates: number; failures: number; log?: string; }
export interface CategoryOverview { category: string; label: string; openings: number; matched: number; }
export interface TopMatchItem { id: number; title: string; companyName: string; companyCategory: string; location: string; url: string; matchScore: number; postedDate?: string; }
export interface Stats {
  companies: number;
  enabledCompanies?: number;
  failingCompanies?: number;
  discovered: number;
  matched: number;
  freshnessDays?: number;
  newToday?: number;
  newTodayMatched?: number;
  applied?: number;
  saved?: number;
  lastRun: Run | null;
  categoryBreakdown?: CategoryOverview[];
  topMatches?: TopMatchItem[];
  byCompany: { company: string; openings: number; matched: number }[];
}
export interface PlatformInfo { platform: string; discovery: boolean; autoApply: boolean; note: string; }
export interface Profile { fullName: string; email: string; phone: string; experienceYears: number; skills: string; locations: string; roles: string; expectedCtc: string; noticePeriodDays: number; minMatchScore: number; freshnessDays: number; /* resumeUrl: string; resumeFileName: string; */ defaultPortalUsername: string; defaultPortalEmail: string; defaultPortalPassword: string | null; defaultPortalPasswordSet: boolean; }
export interface KeywordSuggestion { keyword: string; jobCount: number; }
export interface ProfileSkillCoverage { keyword: string; jobsWithKeyword: number; jobsMissingKeyword: number; pointsLostPerMissingJob: number; }
export interface KeywordSummary { profileKeywords: string; jobsAnalyzed: number; profileSkillCoverage: ProfileSkillCoverage[]; missingCommonKeywords: KeywordSuggestion[]; }
export interface Credential { platform: string; username: string; password: string; updatedAt: string; }
export interface HealthMonitorSnapshot {
  status: string;
  timestamp: string;
  collectionTimeMs: number;
  backend: {
    status: string;
    javaVersion: string;
    jvmName: string;
    profiles: string[];
    uptimeMs: number;
    startedAt: string;
    osName: string;
  };
  render?: {
    environment: string;
    externalUrl?: string;
    serviceId?: string | null;
    instanceId?: string | null;
    gitBranch?: string | null;
    gitCommit?: string | null;
    apiConfigured?: boolean;
    serviceName?: string | null;
    plan?: string | null;
    region?: string | null;
    suspended?: string | null;
    autoDeploy?: string | null;
    latestDeployStatus?: string | null;
    latestDeployFinishedAt?: string | null;
    latestCommitMessage?: string | null;
    renderApiError?: string | null;
  };
  memory: {
    heapUsedMb: number;
    heapCommittedMb: number;
    heapMaxMb: number;
    heapUsagePct: number;
    nonHeapUsedMb: number;
    nonHeapMaxMb: number;
    systemTotalMb: number;
    systemFreeMb: number;
    gcCount: number;
    gcTimeMs: number;
    gcCollectors: string[];
  };
  cpu: {
    availableProcessors: number;
    processCpuPct: number | null;
    systemCpuPct: number | null;
    systemLoadAverage: number | null;
    liveThreads: number;
    peakThreads: number;
    daemonThreads: number;
  };
  database: {
    status: string;
    latencyMs?: number;
    product?: string;
    endpoint?: string;
    sizeMb?: number | null;
    cacheHitPct?: number | null;
    dbConnectionsUsed?: number | null;
    dbConnectionsMax?: number | null;
    flywayVersion?: string | null;
    tableSizesMb?: Record<string, number>;
    companiesCount?: number;
    jobsCount?: number;
    poolMax?: number;
    poolActive?: number;
    poolIdle?: number;
    poolTotal?: number;
    poolWaiting?: number;
    error?: string;
  };
  scheduler: {
    enabled: boolean;
    running: boolean;
    cron?: string;
    zone?: string;
    maxConcurrentCompanies: number;
    workdayConcurrency: number;
    lastRun?: Run | null;
  };
  integrations: {
    emailEnabled: boolean;
    emailTransport: string;
    emailConfigured: boolean;
    emailRecipient: string;
    pdfCompilerAvailable: boolean;
  };
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl.replace(/\/+$/, '');

  stats = () => this.http.get<Stats>(`${this.base}/api/stats`);
  platforms = () => this.http.get<PlatformInfo[]>(`${this.base}/api/platforms`);
  jobs = (matched: boolean | null, applied: boolean, page: number, size: number, serviceMnc = false,
          extra?: { category?: string; categories?: string[]; companyId?: number | null; q?: string; location?: string; skill?: string; sort?: string; saved?: boolean; newToday?: boolean; favoriteOnly?: boolean; includeHidden?: boolean; hiddenOnly?: boolean }) => {
    const params: Record<string, string | number | boolean> = {
      page, size, applied,
      ...(matched === null ? {} : { matched }),
      ...(serviceMnc ? { serviceMnc: true } : {}),
      ...(extra?.category ? { category: extra.category } : {}),
      ...(extra?.categories?.length ? { categories: extra.categories.join(',') } : {}),
      ...(extra?.companyId ? { companyId: extra.companyId } : {}),
      ...(extra?.q ? { q: extra.q } : {}),
      ...(extra?.location ? { location: extra.location } : {}),
      ...(extra?.skill ? { skill: extra.skill } : {}),
      ...(extra?.saved !== undefined ? { saved: extra.saved } : {}),
      ...(extra?.newToday ? { newToday: true } : {}),
      ...(extra?.favoriteOnly ? { favoriteOnly: true } : {}),
      ...(extra?.includeHidden ? { includeHidden: true } : {}),
      ...(extra?.hiddenOnly ? { hiddenOnly: true } : {}),
      ...(extra?.sort ? { sort: extra.sort } : {})
    };
    return this.http.get<Page<Job>>(`${this.base}/api/jobs`, { params });
  };
  categorySummary = (category: string) => this.http.get<CategorySummary>(`${this.base}/api/jobs/category-summary`, { params: { category } });
  categoriesSummary = (categories: string[]) => this.http.get<CategorySummary>(`${this.base}/api/jobs/categories-summary`, { params: { categories: categories.join(',') } });
  setApplied = (id: number, applied: boolean) => this.http.patch<Job>(`${this.base}/api/jobs/${id}/applied`, { applied });
  setSaved = (id: number, saved: boolean) => this.http.patch<Job>(`${this.base}/api/jobs/${id}/saved`, { saved });
  setHidden = (id: number, hidden: boolean) => this.http.patch<Job>(`${this.base}/api/jobs/${id}/hidden`, { hidden });
  thirdPartyJobs = (matched: boolean | null, portal: string, page: number, size: number) =>
    this.http.get<Page<ThirdPartyJob>>(`${this.base}/api/third-party-jobs`, {
      params: { page, size, ...(matched === null ? {} : { matched }), ...(portal ? { portal } : {}) }
    });
  thirdPartySummary = () => this.http.get<ThirdPartySummary>(`${this.base}/api/third-party-jobs/summary`);
  syncThirdPartyJobs = () => this.http.post<ThirdPartySyncResult>(`${this.base}/api/third-party-jobs/sync`, {});
  setThirdPartyApplied = (id: number, applied: boolean) => this.http.patch<ThirdPartyJob>(`${this.base}/api/third-party-jobs/${id}/applied`, { applied });
  companies = () => this.http.get<Company[]>(`${this.base}/api/companies`);
  saveCompany = (c: Company) => c.id ? this.http.put<Company>(`${this.base}/api/companies/${c.id}`, c) : this.http.post<Company>(`${this.base}/api/companies`, c);
  deleteCompany = (id: number) => this.http.delete(`${this.base}/api/companies/${id}`);
  setCompanyFavorite = (id: number, favorite: boolean) => this.http.patch<Company>(`${this.base}/api/companies/${id}/favorite`, { favorite });
  profile = () => this.http.get<Profile>(`${this.base}/api/profile`);
  saveProfile = (p: Profile) => this.http.put<Profile>(`${this.base}/api/profile`, p);
  profileKeywords = () => this.http.get<KeywordSummary>(`${this.base}/api/profile/keywords`);
  addProfileKeyword = (keyword: string) => this.http.post<KeywordSummary>(`${this.base}/api/profile/keywords/add`, { keyword });
  // fetchResume = (url: string) => this.http.post<Profile>(`${this.base}/api/profile/resume/fetch`, { url });
  // uploadResume = (f: File) => { const d = new FormData(); d.append('file', f); return this.http.post<Profile>(`${this.base}/api/profile/resume/upload`, d); };
  credentials = () => this.http.get<Credential[]>(`${this.base}/api/credentials`);
  saveCredential = (platform: string, username: string, password: string) => this.http.put<Credential>(`${this.base}/api/credentials/${platform}`, { username, password });
  deleteCredential = (platform: string) => this.http.delete(`${this.base}/api/credentials/${platform}`);
  runs = () => this.http.get<Run[]>(`${this.base}/api/runs`);
  deleteRuns = () => this.http.delete<{ status: string }>(`${this.base}/api/runs`);
  triggerUrl = (scope?: 'non-workday' | 'workday') =>
    `${this.base}/api/runs/trigger${scope ? `?scope=${scope}` : ''}`;
  trigger = (scope?: 'non-workday' | 'workday') =>
    this.http.post(`${this.base}/api/runs/trigger`, {}, scope ? { params: { scope } } : {});
  stopRun = () => this.http.post<{ status: string }>(`${this.base}/api/runs/stop`, {});
  resetAndRun = () => this.http.post<{ status: string }>(`${this.base}/api/runs/reset-and-run`, {});
  resume = () => this.http.get<ResumeStatus>(`${this.base}/api/resume`);
  uploadResumeFile = (file: File) => { const d = new FormData(); d.append('file', file); return this.http.post<ResumeStatus>(`${this.base}/api/resume/upload`, d); };
  addTexKeywords = (keywords: string[]) => this.http.post<ResumeStatus>(`${this.base}/api/resume/add-tex-keywords`, { keywords });
  prepareTexDownload = () => this.http.post<{ downloadUrl: string }>(`${this.base}/api/resume/prepare-tex-download`, {});
  preparePdfDownload = () => this.http.post<{ downloadUrl: string }>(`${this.base}/api/resume/prepare-pdf-download`, {});
  resumeDownloadFullUrl = (relativePath: string) => `${this.base}${relativePath}`;
  atsDashboard = () => this.http.get<AtsDashboard>(`${this.base}/api/resume/ats-dashboard`);
  healthMonitor = () => this.http.get<HealthMonitorSnapshot>(`${this.base}/api/health-monitor`);
  sendTestEmail = () => this.http.post<{ ok: boolean; transport?: string; to?: string; message?: string }>(`${this.base}/api/health-monitor/test-email`, {});
}
