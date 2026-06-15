import type {
  User,
  MonitoringWell,
  WaterLevelRecord,
  SubsidenceRecord,
  Warning,
  Approval,
  MiningPlan,
  DiagnosisReport,
  ProvinceStat,
  RegionStat,
  WarningLevel,
  WarningStatus,
  WarningType,
  WellStatus,
  SubsidenceSource,
  ApprovalStatus,
  ApprovalType,
  MiningPlanStatus,
  ReportLevel,
} from '@shared/types';

export const API_BASE_URL = 'http://localhost:3001/api';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  total?: number;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | undefined>;
  token?: string | null;
  body?: unknown;
}

const buildQueryString = (params: Record<string, string | number | boolean | undefined>): string => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.append(key, String(value));
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : '';
};

export const getToken = (): string | null => {
  try {
    return localStorage.getItem('auth_token');
  } catch {
    return null;
  }
};

export const request = async <T = unknown>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> => {
  const { params, token, headers, body, ...rest } = options;

  const url = `${API_BASE_URL}${endpoint}${params ? buildQueryString(params) : ''}`;

  const authToken = token ?? getToken();

  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  };

  if (authToken) {
    finalHeaders['Authorization'] = `Bearer ${authToken}`;
  }

  try {
    const response = await fetch(url, {
      ...rest,
      headers: finalHeaders,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });

    const data = (await response.json()) as ApiResponse<T>;
    return data;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '网络请求失败',
    };
  }
};

export const authApi = {
  login: (data: { username: string; password: string }) =>
    request<{ token: string; user: Omit<User, 'password'> }>('/auth/login', {
      method: 'POST',
      body: data,
    }),

  logout: (token?: string) =>
    request<void>('/auth/logout', {
      method: 'POST',
      token,
    }),

  getMe: (token?: string) =>
    request<Omit<User, 'password'>>('/auth/me', {
      method: 'GET',
      token,
    }),
};

export const wellsApi = {
  getWells: (params?: { province?: string; aquifer?: string; status?: WellStatus; regionCode?: string }) =>
    request<MonitoringWell[]>('/wells', {
      method: 'GET',
      params,
    }),

  getWellById: (id: string) =>
    request<MonitoringWell>(`/wells/${id}`, {
      method: 'GET',
    }),

  getWaterLevels: (wellId: string, params?: { days?: number }) =>
    request<WaterLevelRecord[]>(`/wells/${wellId}/water-levels`, {
      method: 'GET',
      params,
    }),
};

export const subsidenceApi = {
  getRecords: (params?: { pointId?: string; months?: number; source?: SubsidenceSource }) =>
    request<SubsidenceRecord[]>('/subsidence', {
      method: 'GET',
      params,
    }),

  getPoints: () =>
    request<unknown[]>('/subsidence/points', {
      method: 'GET',
    }),

  getPointDetail: (pointId: string, params?: { months?: number }) =>
    request<{
      point: unknown;
      records: SubsidenceRecord[];
      latestData: SubsidenceRecord | null;
      trend: 'up' | 'down' | 'stable';
      total: number;
    }>(`/subsidence/${pointId}`, {
      method: 'GET',
      params,
    }),
};

export const warningsApi = {
  getWarnings: (params?: {
    type?: WarningType;
    level?: WarningLevel;
    status?: WarningStatus;
    regionCode?: string;
  }) =>
    request<Warning[]>('/warnings', {
      method: 'GET',
      params,
    }),

  getWarningById: (id: string) =>
    request<Warning>(`/warnings/${id}`, {
      method: 'GET',
    }),

  confirmWarning: (id: string, data?: { comment?: string }) =>
    request<Warning>(`/warnings/${id}/confirm`, {
      method: 'POST',
      body: data,
    }),

  createApprovalFromWarning: (id: string, data?: { proposedBy?: string; type?: ApprovalType; title?: string; content?: string }) =>
    request<Approval>(`/warnings/${id}/create-approval`, {
      method: 'POST',
      body: data,
    }) as Promise<ApiResponse<Approval> & { warning?: Warning; message?: string }>,
};

export const approvalsApi = {
  getApprovals: (params?: { type?: ApprovalType; status?: ApprovalStatus; warningId?: string; regionCode?: string }) =>
    request<Approval[]>('/approvals', {
      method: 'GET',
      params,
    }),

  getApprovalById: (id: string) =>
    request<Approval & { proposerName?: string }>(`/approvals/${id}`, {
      method: 'GET',
    }),

  approve: (id: string, data?: { comment?: string; approvedBy?: string }) =>
    request<Approval>(`/approvals/${id}/approve`, {
      method: 'POST',
      body: data,
    }),

  reject: (id: string, data?: { comment?: string; rejectedBy?: string }) =>
    request<Approval>(`/approvals/${id}/reject`, {
      method: 'POST',
      body: data,
    }),
};

export const plansApi = {
  getPlans: (params?: { year?: number; regionCode?: string; status?: MiningPlanStatus }) =>
    request<MiningPlan[]>('/plans', {
      method: 'GET',
      params,
    }),

  createPlan: (data: {
    year: number;
    regionCode: string;
    regionName: string;
    districtPlans: Array<{
      districtCode: string;
      districtName: string;
      plannedVolume: number;
      redLineVolume: number;
    }>;
    uploadedBy?: string;
  }) =>
    request<MiningPlan>('/plans', {
      method: 'POST',
      body: data,
    }),

  getPrediction: (id: string) =>
    request<{
      planId: string;
      planTitle: string;
      predictions: Array<{
        districtCode: string;
        districtName: string;
        plannedVolume: number;
        redLineVolume: number;
        overVolume: number;
        overRatio: number;
        overallRisk: 'low' | 'medium' | 'high';
        monthlyPredictions: Array<{
          month: number;
          riskScore: number;
          riskLevel: 'low' | 'medium' | 'high';
          predictedWaterLevel: number;
          predictedSubsidence: number;
        }>;
        recommendations: {
          pumpingReductionTarget: number;
          suggestedRechargeWells: number;
          priority: 'urgent' | 'normal' | 'low';
        };
      }>;
      summary: {
        totalDistricts: number;
        highRiskCount: number;
        mediumRiskCount: number;
        lowRiskCount: number;
        totalOverVolume: number;
        totalReductionTarget: number;
        totalRechargeWells: number;
      };
    }>(`/plans/${id}/prediction`, {
      method: 'GET',
    }),
};

export const reportsApi = {
  getReports: (params?: {
    level?: ReportLevel;
    regionCode?: string;
    startDate?: string;
    endDate?: string;
  }) =>
    request<
      Array<{
        id: string;
        title: string;
        reportDate: string;
        regionCode: string;
        regionName: string;
        level: ReportLevel;
        complianceRate: number;
        hotspotCount: number;
        recommendationCount: number;
      }>
    >('/reports', {
      method: 'GET',
      params,
    }),

  getReportById: (id: string) =>
    request<
      DiagnosisReport & {
        waterLevelTrend: Array<{ month: string; avgLevel: number }>;
        subsidenceTrend: Array<{ month: string; subsidenceRate: number }>;
      }
    >(`/reports/${id}`, {
      method: 'GET',
    }),
};

export const statsApi = {
  getProvinceStats: (params?: { sortBy?: string; order?: 'asc' | 'desc' }) =>
    request<ProvinceStat[]>('/stats/provinces', {
      method: 'GET',
      params,
    }),

  getOverview: (params?: { regionCode?: string }) =>
    request<{
      totalWells: number;
      activeWells: number;
      avgWaterLevel: number;
      avgSubsidenceRate: number;
      warningCount: number;
      pendingWarningCount: number;
      complianceRate: number;
      overminingRate: number;
      monthlyWarningTrend: Array<{
        month: string;
        waterLevelWarnings: number;
        subsidenceWarnings: number;
        totalWarnings: number;
      }>;
      topSubsidenceProvinces: Array<{
        code: string;
        name: string;
        avgSubsidenceRate: number;
        cumulativeSubsidence: number;
        warningCount: number;
      }>;
      topOverminingProvinces: Array<{
        code: string;
        name: string;
        overminingRate: number;
        wellCount: number;
      }>;
      aquiferStats: Array<{
        name: string;
        wellCount: number;
        overminingRate: number;
        avgSubsidenceRate: number;
      }>;
      provinceStats: (ProvinceStat & { code: string; name: string; avgSubsidenceRate: number; cumulativeSubsidence: number; wellCount: number })[];
      regionStats: RegionStat[];
    }>('/stats/overview', {
      method: 'GET',
      params,
    }),
};
