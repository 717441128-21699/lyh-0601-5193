export type UserRole = 'national' | 'provincial' | 'municipal' | 'station';

export type User = {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  regionCode: string;
  regionName: string;
};

export type WellStatus = 'active' | 'inactive' | 'maintenance';

export type MonitoringWell = {
  id: string;
  code: string;
  name: string;
  province: string;
  city: string;
  district: string;
  regionCode: string;
  aquifer: string;
  longitude: number;
  latitude: number;
  depth: number;
  status: WellStatus;
};

export type WaterLevelRecord = {
  id: string;
  wellId: string;
  timestamp: string;
  waterLevel: number;
  waterDepth: number;
  temperature: number;
  conductivity: number;
};

export type SubsidenceSource = 'GNSS' | 'InSAR';

export type SubsidenceRecord = {
  id: string;
  pointId: string;
  timestamp: string;
  cumulativeSubsidence: number;
  subsidenceRate: number;
  source: SubsidenceSource;
};

export type WarningType = 'water_level' | 'subsidence';

export type WarningLevel = 1 | 2 | 3;

export type WarningStatus = 'pending' | 'confirmed' | 'processing' | 'resolved';

export type Warning = {
  id: string;
  type: WarningType;
  level: WarningLevel;
  regionCode: string;
  regionName: string;
  triggeredAt: string;
  description: string;
  status: WarningStatus;
  relatedWells: string[];
};

export type ApprovalType = 'pumping_reduction' | 'recharge';

export type ApprovalStatus =
  | 'station_pending'
  | 'provincial_pending'
  | 'national_pending'
  | 'approved'
  | 'rejected';

export type ApprovalStep = {
  approvedBy?: string;
  approvedAt?: string;
  comment?: string;
  approved?: boolean;
};

export type Approval = {
  id: string;
  warningId: string;
  type: ApprovalType;
  title: string;
  content: string;
  proposedBy: string;
  regionCode: string;
  regionName: string;
  status: ApprovalStatus;
  stationApproval?: ApprovalStep;
  provincialApproval?: ApprovalStep;
  nationalApproval?: ApprovalStep;
  createdAt: string;
  warningData?: Pick<Warning, 'id' | 'level' | 'description' | 'status'> & { title?: string };
};

export type MiningPlanStatus = 'draft' | 'submitted' | 'approved';

export type RiskLevel = 'low' | 'medium' | 'high';

export type DistrictPlan = {
  districtCode: string;
  districtName: string;
  plannedVolume: number;
  redLineVolume: number;
  predictedRisk: RiskLevel;
};

export type MiningPlan = {
  id: string;
  year: number;
  regionCode: string;
  regionName: string;
  districtPlans: DistrictPlan[];
  uploadedAt: string;
  uploadedBy: string;
  status: MiningPlanStatus;
};

export type ReportLevel = 'weekly' | 'monthly';

export type WaterLevelAnalysis = {
  avgLevel: number;
  yearOnYearChange: number;
  monthOnMonthChange: number;
  trend: 'up' | 'down' | 'stable';
};

export type SubsidenceHotspot = {
  id: string;
  name: string;
  location: string;
  cumulativeSubsidence: number;
  annualRate: number;
  riskLevel: 'low' | 'medium' | 'high';
};

export type DiagnosisReport = {
  id: string;
  title: string;
  reportDate: string;
  regionCode: string;
  regionName: string;
  level: ReportLevel;
  waterLevelAnalysis: WaterLevelAnalysis;
  subsidenceHotspots: SubsidenceHotspot[];
  complianceRate: number;
  recommendations: string[];
  waterLevelTrend?: Array<{ month: string; avgLevel: number }>;
  subsidenceTrend?: Array<{ month: string; subsidenceRate: number }>;
};

export type ProvinceStat = {
  id?: string;
  province: string;
  provinceCode?: string;
  wellCount?: number;
  averageWaterLevel?: number;
  waterLevelChange?: number;
  overminingRate: number;
  overExtractionRate?: number;
  subsidenceRate: number;
  subsidenceArea?: number;
  warningCount: number;
  grade?: 'severe' | 'moderate' | 'mild' | 'normal';
};

export type RegionStat = {
  regionCode: string;
  regionName: string;
  wellCount: number;
  activeWellCount: number;
  avgWaterLevel: number;
  avgSubsidenceRate: number;
  warningCount: number;
  complianceRate: number;
};

export type CityStat = {
  city: string;
  wellCount: number;
  activeWellCount: number;
  avgWaterLevel: number;
  avgSubsidenceRate: number;
  warningCount: number;
};
