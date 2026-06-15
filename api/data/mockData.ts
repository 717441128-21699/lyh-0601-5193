
export interface User {
  id: string
  username: string
  name: string
  role: 'national' | 'provincial' | 'municipal' | 'station'
  regionCode: string
  regionName: string
  password: string
}

export interface MonitoringWell {
  id: string
  code: string
  name: string
  province: string
  city: string
  district: string
  regionCode: string
  aquifer: string
  longitude: number
  latitude: number
  depth: number
  status: 'active' | 'inactive' | 'maintenance'
}

export interface WaterLevelRecord {
  id: string
  wellId: string
  timestamp: string
  waterLevel: number
  waterDepth: number
  temperature: number
  conductivity: number
}

export interface SubsidenceRecord {
  id: string
  pointId: string
  timestamp: string
  cumulativeSubsidence: number
  subsidenceRate: number
  source: 'GNSS' | 'InSAR'
}

export interface Warning {
  id: string
  type: 'water_level' | 'subsidence'
  level: 1 | 2 | 3
  regionCode: string
  regionName: string
  triggeredAt: string
  description: string
  status: 'pending' | 'confirmed' | 'processing' | 'resolved'
  relatedWells: string[]
}

export interface Approval {
  id: string
  warningId: string
  type: 'pumping_reduction' | 'recharge'
  title: string
  content: string
  proposedBy: string
  regionCode: string
  regionName: string
  status: 'station_pending' | 'provincial_pending' | 'national_pending' | 'approved' | 'rejected'
  stationApproval?: { approved: boolean; comment: string; approvedBy: string; approvedAt: string }
  provincialApproval?: { approved: boolean; comment: string; approvedBy: string; approvedAt: string }
  nationalApproval?: { approved: boolean; comment: string; approvedBy: string; approvedAt: string }
  createdAt: string
  warningData?: Pick<Warning, 'id' | 'level' | 'description' | 'status'> & { title?: string }
}

export interface MiningPlan {
  id: string
  year: number
  regionCode: string
  regionName: string
  districtPlans: DistrictPlan[]
  uploadedAt: string
  uploadedBy: string
  status: 'draft' | 'submitted' | 'approved'
}

export interface DistrictPlan {
  districtCode: string
  districtName: string
  plannedVolume: number
  redLineVolume: number
  predictedRisk: 'low' | 'medium' | 'high'
}

export interface DiagnosisReport {
  id: string
  title: string
  reportDate: string
  regionCode: string
  regionName: string
  level: 'weekly' | 'monthly'
  waterLevelAnalysis: WaterLevelAnalysis
  subsidenceHotspots: SubsidenceHotspot[]
  complianceRate: number
  recommendations: string[]
}

export interface WaterLevelAnalysis {
  avgLevel: number
  yearOnYearChange: number
  monthOnMonthChange: number
  trend: 'up' | 'down' | 'stable'
}

export interface SubsidenceHotspot {
  id: string
  name: string
  location: string
  cumulativeSubsidence: number
  annualRate: number
  riskLevel: 'low' | 'medium' | 'high'
}

export interface ProvinceStats {
  code: string
  name: string
  wellCount: number
  overminingRate: number
  avgSubsidenceRate: number
  warningCount: number
  cumulativeSubsidence: number
}

export const users: User[] = [
  {
    id: 'user-1',
    username: 'admin',
    name: '张建国',
    role: 'national',
    regionCode: '100000',
    regionName: '全国',
    password: '123456'
  },
  {
    id: 'user-2',
    username: 'hebei_admin',
    name: '李水利',
    role: 'provincial',
    regionCode: '130000',
    regionName: '河北省',
    password: '123456'
  },
  {
    id: 'user-3',
    username: 'shijiazhuang_admin',
    name: '王监测',
    role: 'municipal',
    regionCode: '130100',
    regionName: '石家庄市',
    password: '123456'
  },
  {
    id: 'user-4',
    username: 'station_01',
    name: '赵工',
    role: 'station',
    regionCode: '130102',
    regionName: '长安区监测站',
    password: '123456'
  },
  {
    id: 'user-5',
    username: 'shandong_admin',
    name: '孙治水',
    role: 'provincial',
    regionCode: '370000',
    regionName: '山东省',
    password: '123456'
  }
]

export const monitoringWells: MonitoringWell[] = [
  {
    id: 'well-1',
    code: 'HB-SJZ-001',
    name: '石家庄长安区1号井',
    province: '河北省',
    city: '石家庄市',
    district: '长安区',
    regionCode: '130102',
    aquifer: '第四系含水层',
    longitude: 114.52,
    latitude: 38.05,
    depth: 150,
    status: 'active'
  },
  {
    id: 'well-2',
    code: 'HB-SJZ-002',
    name: '石家庄桥西区2号井',
    province: '河北省',
    city: '石家庄市',
    district: '桥西区',
    regionCode: '130104',
    aquifer: '第四系含水层',
    longitude: 114.46,
    latitude: 38.02,
    depth: 180,
    status: 'active'
  },
  {
    id: 'well-3',
    code: 'HB-HD-001',
    name: '邯郸邯山区1号井',
    province: '河北省',
    city: '邯郸市',
    district: '邯山区',
    regionCode: '130402',
    aquifer: '奥陶系含水层',
    longitude: 114.49,
    latitude: 36.60,
    depth: 320,
    status: 'active'
  },
  {
    id: 'well-4',
    code: 'HB-BD-001',
    name: '保定竞秀区1号井',
    province: '河北省',
    city: '保定市',
    district: '竞秀区',
    regionCode: '130602',
    aquifer: '第四系含水层',
    longitude: 115.48,
    latitude: 38.87,
    depth: 200,
    status: 'maintenance'
  },
  {
    id: 'well-5',
    code: 'SD-JN-001',
    name: '济南历下区1号井',
    province: '山东省',
    city: '济南市',
    district: '历下区',
    regionCode: '370102',
    aquifer: '寒武系含水层',
    longitude: 117.02,
    latitude: 36.67,
    depth: 280,
    status: 'active'
  },
  {
    id: 'well-6',
    code: 'SD-QD-001',
    name: '青岛城阳区1号井',
    province: '山东省',
    city: '青岛市',
    district: '城阳区',
    regionCode: '370214',
    aquifer: '第四系含水层',
    longitude: 120.39,
    latitude: 36.31,
    depth: 120,
    status: 'active'
  },
  {
    id: 'well-7',
    code: 'SX-TY-001',
    name: '太原小店区1号井',
    province: '山西省',
    city: '太原市',
    district: '小店区',
    regionCode: '140105',
    aquifer: '第四系含水层',
    longitude: 112.55,
    latitude: 37.80,
    depth: 250,
    status: 'active'
  },
  {
    id: 'well-8',
    code: 'HA-ZZ-001',
    name: '郑州金水区1号井',
    province: '河南省',
    city: '郑州市',
    district: '金水区',
    regionCode: '410105',
    aquifer: '第四系含水层',
    longitude: 113.66,
    latitude: 34.76,
    depth: 180,
    status: 'active'
  },
  {
    id: 'well-9',
    code: 'BJ-TZ-001',
    name: '北京通州区1号井',
    province: '北京市',
    city: '北京市',
    district: '通州区',
    regionCode: '110112',
    aquifer: '第四系含水层',
    longitude: 116.66,
    latitude: 39.91,
    depth: 220,
    status: 'active'
  },
  {
    id: 'well-10',
    code: 'TJ-BQ-001',
    name: '天津滨海新区1号井',
    province: '天津市',
    city: '天津市',
    district: '滨海新区',
    regionCode: '120116',
    aquifer: '新近系含水层',
    longitude: 117.70,
    latitude: 39.03,
    depth: 400,
    status: 'active'
  }
]

const generateWaterLevelRecords = (wellId: string, days: number = 90): WaterLevelRecord[] => {
  const records: WaterLevelRecord[] = []
  const now = new Date()
  let baseLevel = 15 + Math.random() * 10
  let baseDepth = 10 + Math.random() * 10

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const change = (Math.random() - 0.55) * 0.3
    baseLevel += change
    baseDepth -= change
    records.push({
      id: `wl-${wellId}-${i}`,
      wellId,
      timestamp: date.toISOString(),
      waterLevel: Math.round(baseLevel * 100) / 100,
      waterDepth: Math.round(baseDepth * 100) / 100,
      temperature: Math.round((12 + Math.random() * 6) * 10) / 10,
      conductivity: Math.round((800 + Math.random() * 400) * 10) / 10
    })
  }
  return records
}

export const waterLevelRecords: WaterLevelRecord[] = [
  ...generateWaterLevelRecords('well-1'),
  ...generateWaterLevelRecords('well-2'),
  ...generateWaterLevelRecords('well-3'),
  ...generateWaterLevelRecords('well-5'),
  ...generateWaterLevelRecords('well-6'),
  ...generateWaterLevelRecords('well-7'),
  ...generateWaterLevelRecords('well-8'),
  ...generateWaterLevelRecords('well-9'),
  ...generateWaterLevelRecords('well-10')
]

const subsidencePoints = [
  { pointId: 'sub-001', name: '石家庄沉降点A', longitude: 114.52, latitude: 38.05 },
  { pointId: 'sub-002', name: '石家庄沉降点B', longitude: 114.48, latitude: 38.08 },
  { pointId: 'sub-003', name: '邯郸沉降点A', longitude: 114.49, latitude: 36.60 },
  { pointId: 'sub-004', name: '济南沉降点A', longitude: 117.02, latitude: 36.67 },
  { pointId: 'sub-005', name: '太原沉降点A', longitude: 112.55, latitude: 37.80 },
  { pointId: 'sub-006', name: '郑州沉降点A', longitude: 113.66, latitude: 34.76 },
  { pointId: 'sub-007', name: '北京沉降点A', longitude: 116.66, latitude: 39.91 },
  { pointId: 'sub-008', name: '天津沉降点A', longitude: 117.70, latitude: 39.03 }
]

export { subsidencePoints }

const generateSubsidenceRecords = (pointId: string, months: number = 24): SubsidenceRecord[] => {
  const records: SubsidenceRecord[] = []
  const now = new Date()
  let cumulative = Math.random() * 50
  const baseRate = 10 + Math.random() * 20

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now)
    date.setMonth(date.getMonth() - i)
    const rateChange = (Math.random() - 0.3) * 2
    const rate = Math.max(0, baseRate + rateChange)
    cumulative += rate / 12
    records.push({
      id: `subs-${pointId}-${i}`,
      pointId,
      timestamp: date.toISOString(),
      cumulativeSubsidence: Math.round(cumulative * 100) / 100,
      subsidenceRate: Math.round(rate * 100) / 100,
      source: i % 3 === 0 ? 'InSAR' : 'GNSS'
    })
  }
  return records
}

export const subsidenceRecords: SubsidenceRecord[] = subsidencePoints.flatMap(p =>
  generateSubsidenceRecords(p.pointId)
)

export const warnings: Warning[] = [
  {
    id: 'warn-1',
    type: 'water_level',
    level: 1,
    regionCode: '130100',
    regionName: '石家庄市',
    triggeredAt: '2026-06-10T08:30:00.000Z',
    description: '石家庄长安区1号井连续3个月水位降深超过30%，当前水位降至警戒线以下',
    status: 'pending',
    relatedWells: ['well-1']
  },
  {
    id: 'warn-2',
    type: 'subsidence',
    level: 1,
    regionCode: '130400',
    regionName: '邯郸市',
    triggeredAt: '2026-06-08T14:15:00.000Z',
    description: '邯郸邯山区沉降速率连续2个月超过2cm/年，沉降漏斗持续扩大',
    status: 'confirmed',
    relatedWells: ['well-3']
  },
  {
    id: 'warn-3',
    type: 'water_level',
    level: 2,
    regionCode: '130600',
    regionName: '保定市',
    triggeredAt: '2026-06-05T10:00:00.000Z',
    description: '保定地区多个监测井水位呈持续下降趋势，需关注',
    status: 'processing',
    relatedWells: ['well-4']
  },
  {
    id: 'warn-4',
    type: 'subsidence',
    level: 2,
    regionCode: '370100',
    regionName: '济南市',
    triggeredAt: '2026-06-03T09:45:00.000Z',
    description: '济南历下区沉降速率接近警戒线',
    status: 'resolved',
    relatedWells: ['well-5']
  },
  {
    id: 'warn-5',
    type: 'water_level',
    level: 3,
    regionCode: '140100',
    regionName: '太原市',
    triggeredAt: '2026-06-01T16:20:00.000Z',
    description: '太原小店区1号井水位出现异常波动',
    status: 'resolved',
    relatedWells: ['well-7']
  },
  {
    id: 'warn-6',
    type: 'subsidence',
    level: 1,
    regionCode: '120116',
    regionName: '天津市滨海新区',
    triggeredAt: '2026-06-12T11:00:00.000Z',
    description: '天津滨海新区累计沉降量已超过80mm，沉降风险极高',
    status: 'pending',
    relatedWells: ['well-10']
  }
]

export const approvals: Approval[] = [
  {
    id: 'app-1',
    warningId: 'warn-1',
    type: 'pumping_reduction',
    title: '石家庄市长安区地下水压采方案',
    content: '建议对长安区1号井周边工业用水企业实施压采，计划压采量为每月5000立方米，同时启动回灌井补水措施。预计实施后3个月内水位可恢复至安全水平。',
    proposedBy: 'station_01',
    regionCode: '130102',
    regionName: '石家庄市长安区',
    status: 'station_pending',
    createdAt: '2026-06-11T09:00:00.000Z'
  },
  {
    id: 'app-2',
    warningId: 'warn-2',
    type: 'recharge',
    title: '邯郸市邯山区地下水回灌工程方案',
    content: '针对邯郸邯山区沉降严重问题，建议在沉降漏斗中心区域新建2口回灌井，年回灌量100万立方米，同时加强周边企业用水管控。',
    proposedBy: 'hebei_admin',
    regionCode: '130402',
    regionName: '邯郸市邯山区',
    status: 'provincial_pending',
    stationApproval: {
      approved: true,
      comment: '情况属实，方案可行，建议省级复核后尽快实施',
      approvedBy: '赵工',
      approvedAt: '2026-06-09T10:30:00.000Z'
    },
    createdAt: '2026-06-08T15:00:00.000Z'
  },
  {
    id: 'app-3',
    warningId: 'warn-4',
    type: 'pumping_reduction',
    title: '济南市历下区压采调整方案',
    content: '历下区部分企业已完成节水改造，建议调整压采指标，将原压采量从30%降至20%，兼顾经济发展与水资源保护。',
    proposedBy: 'shandong_admin',
    regionCode: '370102',
    regionName: '济南市历下区',
    status: 'approved',
    stationApproval: {
      approved: true,
      comment: '已核实企业节水改造完成情况，数据真实',
      approvedBy: '监测站李工',
      approvedAt: '2026-06-04T14:00:00.000Z'
    },
    provincialApproval: {
      approved: true,
      comment: '同意调整方案，要求后续加强监管',
      approvedBy: '孙治水',
      approvedAt: '2026-06-05T09:00:00.000Z'
    },
    nationalApproval: {
      approved: true,
      comment: '同意，需持续跟踪水位变化情况',
      approvedBy: '张建国',
      approvedAt: '2026-06-06T16:00:00.000Z'
    },
    createdAt: '2026-06-03T11:00:00.000Z'
  }
]

export const miningPlans: MiningPlan[] = [
  {
    id: 'plan-1',
    year: 2026,
    regionCode: '130000',
    regionName: '河北省',
    districtPlans: [
      { districtCode: '130100', districtName: '石家庄市', plannedVolume: 12000, redLineVolume: 10000, predictedRisk: 'high' },
      { districtCode: '130400', districtName: '邯郸市', plannedVolume: 8500, redLineVolume: 8000, predictedRisk: 'medium' },
      { districtCode: '130600', districtName: '保定市', plannedVolume: 9000, redLineVolume: 9500, predictedRisk: 'low' },
      { districtCode: '130200', districtName: '唐山市', plannedVolume: 15000, redLineVolume: 14000, predictedRisk: 'medium' }
    ],
    uploadedAt: '2026-05-20T10:00:00.000Z',
    uploadedBy: 'hebei_admin',
    status: 'submitted'
  },
  {
    id: 'plan-2',
    year: 2026,
    regionCode: '370000',
    regionName: '山东省',
    districtPlans: [
      { districtCode: '370100', districtName: '济南市', plannedVolume: 8000, redLineVolume: 8500, predictedRisk: 'low' },
      { districtCode: '370200', districtName: '青岛市', plannedVolume: 6000, redLineVolume: 6500, predictedRisk: 'low' },
      { districtCode: '370300', districtName: '淄博市', plannedVolume: 7500, redLineVolume: 7000, predictedRisk: 'medium' }
    ],
    uploadedAt: '2026-05-25T14:30:00.000Z',
    uploadedBy: 'shandong_admin',
    status: 'approved'
  },
  {
    id: 'plan-3',
    year: 2026,
    regionCode: '130100',
    regionName: '石家庄市',
    districtPlans: [
      { districtCode: '130102', districtName: '长安区', plannedVolume: 3000, redLineVolume: 2500, predictedRisk: 'high' },
      { districtCode: '130104', districtName: '桥西区', plannedVolume: 2800, redLineVolume: 2600, predictedRisk: 'medium' },
      { districtCode: '130105', districtName: '新华区', plannedVolume: 2500, redLineVolume: 2700, predictedRisk: 'low' }
    ],
    uploadedAt: '2026-05-28T09:15:00.000Z',
    uploadedBy: 'shijiazhuang_admin',
    status: 'draft'
  },
  {
    id: 'plan-4',
    year: 2026,
    regionCode: '130102',
    regionName: '石家庄市长安区',
    districtPlans: [
      { districtCode: '130102', districtName: '长安区', plannedVolume: 3000, redLineVolume: 2500, predictedRisk: 'high' }
    ],
    uploadedAt: '2026-06-01T14:20:00.000Z',
    uploadedBy: 'station_01',
    status: 'submitted'
  },
  {
    id: 'plan-5',
    year: 2026,
    regionCode: '130400',
    regionName: '邯郸市',
    districtPlans: [
      { districtCode: '130402', districtName: '邯山区', plannedVolume: 2500, redLineVolume: 2200, predictedRisk: 'high' },
      { districtCode: '130403', districtName: '丛台区', plannedVolume: 2200, redLineVolume: 2400, predictedRisk: 'medium' },
      { districtCode: '130404', districtName: '复兴区', plannedVolume: 2000, redLineVolume: 2100, predictedRisk: 'low' }
    ],
    uploadedAt: '2026-06-02T10:45:00.000Z',
    uploadedBy: 'hebei_admin',
    status: 'draft'
  }
]

export const diagnosisReports: DiagnosisReport[] = [
  {
    id: 'report-1',
    title: '河北省地下水超采与地面沉降诊断周报（第24周）',
    reportDate: '2026-06-14',
    regionCode: '130000',
    regionName: '河北省',
    level: 'weekly',
    waterLevelAnalysis: {
      avgLevel: 18.5,
      yearOnYearChange: -8.2,
      monthOnMonthChange: -1.5,
      trend: 'down'
    },
    subsidenceHotspots: [
      { id: 'hs-1', name: '石家庄沉降漏斗', location: '石家庄市长安区-桥西区', cumulativeSubsidence: 156.8, annualRate: 28.5, riskLevel: 'high' },
      { id: 'hs-2', name: '邯郸沉降区', location: '邯郸市邯山区', cumulativeSubsidence: 89.3, annualRate: 22.1, riskLevel: 'high' },
      { id: 'hs-3', name: '保定异常区', location: '保定市竞秀区', cumulativeSubsidence: 45.2, annualRate: 12.3, riskLevel: 'medium' }
    ],
    complianceRate: 78.5,
    recommendations: [
      '加快石家庄市压采方案审批进度，确保本月底前启动实施',
      '邯郸回灌工程前期工作需加速推进，建议纳入省级重点项目',
      '建议增加保定地区监测井密度，提升沉降监测精度',
      '组织开展全省工业用水专项检查行动'
    ]
  },
  {
    id: 'report-2',
    title: '山东省地下水监测诊断月报（2026年5月）',
    reportDate: '2026-06-05',
    regionCode: '370000',
    regionName: '山东省',
    level: 'monthly',
    waterLevelAnalysis: {
      avgLevel: 22.3,
      yearOnYearChange: -3.1,
      monthOnMonthChange: 0.2,
      trend: 'stable'
    },
    subsidenceHotspots: [
      { id: 'hs-4', name: '济南历下沉降区', location: '济南市历下区', cumulativeSubsidence: 67.5, annualRate: 15.8, riskLevel: 'medium' },
      { id: 'hs-5', name: '淄博张店沉降区', location: '淄博市张店区', cumulativeSubsidence: 52.1, annualRate: 14.2, riskLevel: 'medium' }
    ],
    complianceRate: 86.2,
    recommendations: [
      '济南市历下区压采调整方案执行效果良好，建议总结经验推广',
      '淄博市需加强地下水开采管控，防范沉降风险升级',
      '青岛地区地下水位保持稳定，可适当优化监测频次'
    ]
  },
  {
    id: 'report-3',
    title: '全国地下水超采监测诊断周报（第24周）',
    reportDate: '2026-06-14',
    regionCode: '100000',
    regionName: '全国',
    level: 'weekly',
    waterLevelAnalysis: {
      avgLevel: 25.6,
      yearOnYearChange: -2.8,
      monthOnMonthChange: -0.6,
      trend: 'down'
    },
    subsidenceHotspots: [
      { id: 'hs-6', name: '华北沉降带核心区', location: '京津冀平原区', cumulativeSubsidence: 320.5, annualRate: 35.2, riskLevel: 'high' },
      { id: 'hs-7', name: '石家庄沉降漏斗', location: '河北省石家庄市', cumulativeSubsidence: 156.8, annualRate: 28.5, riskLevel: 'high' },
      { id: 'hs-8', name: '天津滨海沉降区', location: '天津市滨海新区', cumulativeSubsidence: 82.1, annualRate: 24.6, riskLevel: 'high' }
    ],
    complianceRate: 81.3,
    recommendations: [
      '京津冀协同压采工作需进一步深化，建立跨区域联动机制',
      '建议将天津滨海新区纳入国家级地面沉降防控重点区',
      '全国地下水监测网络运行状态良好，继续保持数据质量管控'
    ]
  },
  {
    id: 'report-4',
    title: '河北省地下水超采监测诊断月报（2026年5月）',
    reportDate: '2026-06-08',
    regionCode: '130000',
    regionName: '河北省',
    level: 'monthly',
    waterLevelAnalysis: {
      avgLevel: 18.8,
      yearOnYearChange: -7.5,
      monthOnMonthChange: -1.2,
      trend: 'down'
    },
    subsidenceHotspots: [
      { id: 'hs-9', name: '石家庄沉降漏斗', location: '石家庄市', cumulativeSubsidence: 152.3, annualRate: 27.8, riskLevel: 'high' },
      { id: 'hs-10', name: '邯郸沉降区', location: '邯郸市', cumulativeSubsidence: 87.6, annualRate: 21.5, riskLevel: 'high' }
    ],
    complianceRate: 76.8,
    recommendations: [
      '全省5月合规率较上月下降1.7个百分点，需加强执法检查',
      '建议在石家庄、邯郸等重灾区启动应急回灌措施',
      '加快推进农业节水灌溉改造项目'
    ]
  },
  {
    id: 'report-5',
    title: '石家庄市地下水超采与地面沉降诊断周报（第24周）',
    reportDate: '2026-06-14',
    regionCode: '130100',
    regionName: '石家庄市',
    level: 'weekly',
    waterLevelAnalysis: {
      avgLevel: 16.8,
      yearOnYearChange: -10.5,
      monthOnMonthChange: -2.1,
      trend: 'down'
    },
    subsidenceHotspots: [
      { id: 'hs-11', name: '长安区沉降中心', location: '石家庄市长安区', cumulativeSubsidence: 162.3, annualRate: 30.2, riskLevel: 'high' },
      { id: 'hs-12', name: '桥西区沉降带', location: '石家庄市桥西区', cumulativeSubsidence: 148.5, annualRate: 26.8, riskLevel: 'high' }
    ],
    complianceRate: 72.3,
    recommendations: [
      '加快长安区1号井周边压采方案审批，尽快启动实施',
      '桥西区需加强工业用水管控，降低开采强度',
      '建议在长安区、桥西区增设临时监测点，提升监测密度',
      '组织开展石家庄市重点用水企业专项检查'
    ]
  },
  {
    id: 'report-6',
    title: '石家庄市地下水超采监测诊断月报（2026年5月）',
    reportDate: '2026-06-08',
    regionCode: '130100',
    regionName: '石家庄市',
    level: 'monthly',
    waterLevelAnalysis: {
      avgLevel: 17.2,
      yearOnYearChange: -9.8,
      monthOnMonthChange: -1.8,
      trend: 'down'
    },
    subsidenceHotspots: [
      { id: 'hs-13', name: '石家庄沉降漏斗核心区', location: '长安区-桥西区交界', cumulativeSubsidence: 158.6, annualRate: 29.5, riskLevel: 'high' }
    ],
    complianceRate: 70.5,
    recommendations: [
      '全市5月合规率较上月下降2.3个百分点，需加大执法力度',
      '建议启动长安区、桥西区作为市级重点管控区域',
      '加快推进石家庄市节水改造项目落地实施'
    ]
  },
  {
    id: 'report-7',
    title: '石家庄市长安区地下水监测诊断周报（第24周）',
    reportDate: '2026-06-14',
    regionCode: '130102',
    regionName: '石家庄市长安区',
    level: 'weekly',
    waterLevelAnalysis: {
      avgLevel: 15.2,
      yearOnYearChange: -12.3,
      monthOnMonthChange: -2.8,
      trend: 'down'
    },
    subsidenceHotspots: [
      { id: 'hs-14', name: '长安区1号井周边', location: '长安区1号井周边500米范围', cumulativeSubsidence: 175.2, annualRate: 32.5, riskLevel: 'high' }
    ],
    complianceRate: 65.8,
    recommendations: [
      '长安区1号井水位持续下降，需立即启动压采措施',
      '建议对1号井周边工业企业实施限产限采',
      '加快回灌井建设进度，争取本月底前投入使用'
    ]
  },
  {
    id: 'report-8',
    title: '石家庄市桥西区地下水监测诊断周报（第24周）',
    reportDate: '2026-06-14',
    regionCode: '130104',
    regionName: '石家庄市桥西区',
    level: 'weekly',
    waterLevelAnalysis: {
      avgLevel: 17.5,
      yearOnYearChange: -8.6,
      monthOnMonthChange: -1.5,
      trend: 'down'
    },
    subsidenceHotspots: [
      { id: 'hs-15', name: '桥西区2号井区域', location: '桥西区2号井周边', cumulativeSubsidence: 135.6, annualRate: 24.2, riskLevel: 'high' }
    ],
    complianceRate: 74.2,
    recommendations: [
      '桥西区2号井水位下降趋势明显，需加强监测',
      '建议调整桥西区开采计划，降低开采强度',
      '组织桥西区重点用水企业节水培训'
    ]
  },
  {
    id: 'report-9',
    title: '邯郸市地下水超采与地面沉降诊断周报（第24周）',
    reportDate: '2026-06-14',
    regionCode: '130400',
    regionName: '邯郸市',
    level: 'weekly',
    waterLevelAnalysis: {
      avgLevel: 19.2,
      yearOnYearChange: -7.2,
      monthOnMonthChange: -1.2,
      trend: 'down'
    },
    subsidenceHotspots: [
      { id: 'hs-16', name: '邯山区沉降中心', location: '邯郸市邯山区', cumulativeSubsidence: 92.5, annualRate: 23.6, riskLevel: 'high' }
    ],
    complianceRate: 75.6,
    recommendations: [
      '邯郸邯山区沉降速率持续偏高，需加快回灌工程进度',
      '建议加强邯郸地区工业用水管控',
      '增加邯山区监测井密度'
    ]
  },
  {
    id: 'report-10',
    title: '保定市地下水监测诊断周报（第24周）',
    reportDate: '2026-06-14',
    regionCode: '130600',
    regionName: '保定市',
    level: 'weekly',
    waterLevelAnalysis: {
      avgLevel: 20.5,
      yearOnYearChange: -5.2,
      monthOnMonthChange: -0.8,
      trend: 'down'
    },
    subsidenceHotspots: [
      { id: 'hs-17', name: '竞秀区异常区', location: '保定市竞秀区', cumulativeSubsidence: 48.3, annualRate: 13.2, riskLevel: 'medium' }
    ],
    complianceRate: 82.5,
    recommendations: [
      '保定地区水位呈缓慢下降趋势，需持续关注',
      '建议竞秀区1号井完成维护后加强监测',
      '可适当增加保定地区监测频次'
    ]
  },
  {
    id: 'report-11',
    title: '济南市地下水监测诊断周报（第24周）',
    reportDate: '2026-06-14',
    regionCode: '370100',
    regionName: '济南市',
    level: 'weekly',
    waterLevelAnalysis: {
      avgLevel: 23.5,
      yearOnYearChange: -3.5,
      monthOnMonthChange: -0.5,
      trend: 'stable'
    },
    subsidenceHotspots: [
      { id: 'hs-18', name: '历下区沉降区', location: '济南市历下区', cumulativeSubsidence: 69.2, annualRate: 16.5, riskLevel: 'medium' }
    ],
    complianceRate: 85.3,
    recommendations: [
      '历下区压采调整方案效果良好，继续保持',
      '建议加强济南泉域保护区地下水保护力度',
      '持续监测历下区沉降变化趋势'
    ]
  }
]

export const provinceStats: ProvinceStats[] = [
  { code: '110000', name: '北京市', wellCount: 156, overminingRate: 42.5, avgSubsidenceRate: 25.8, warningCount: 8, cumulativeSubsidence: 285.6 },
  { code: '120000', name: '天津市', wellCount: 142, overminingRate: 48.2, avgSubsidenceRate: 32.1, warningCount: 12, cumulativeSubsidence: 312.4 },
  { code: '130000', name: '河北省', wellCount: 856, overminingRate: 38.6, avgSubsidenceRate: 22.5, warningCount: 35, cumulativeSubsidence: 256.8 },
  { code: '140000', name: '山西省', wellCount: 325, overminingRate: 25.3, avgSubsidenceRate: 12.8, warningCount: 6, cumulativeSubsidence: 98.5 },
  { code: '150000', name: '内蒙古自治区', wellCount: 198, overminingRate: 18.2, avgSubsidenceRate: 8.5, warningCount: 3, cumulativeSubsidence: 45.2 },
  { code: '210000', name: '辽宁省', wellCount: 286, overminingRate: 22.1, avgSubsidenceRate: 10.2, warningCount: 5, cumulativeSubsidence: 78.6 },
  { code: '220000', name: '吉林省', wellCount: 145, overminingRate: 12.5, avgSubsidenceRate: 5.6, warningCount: 2, cumulativeSubsidence: 32.1 },
  { code: '230000', name: '黑龙江省', wellCount: 178, overminingRate: 15.8, avgSubsidenceRate: 6.8, warningCount: 2, cumulativeSubsidence: 42.5 },
  { code: '310000', name: '上海市', wellCount: 98, overminingRate: 35.2, avgSubsidenceRate: 18.5, warningCount: 7, cumulativeSubsidence: 156.3 },
  { code: '320000', name: '江苏省', wellCount: 425, overminingRate: 28.5, avgSubsidenceRate: 15.2, warningCount: 10, cumulativeSubsidence: 125.8 },
  { code: '330000', name: '浙江省', wellCount: 312, overminingRate: 18.6, avgSubsidenceRate: 8.2, warningCount: 4, cumulativeSubsidence: 65.2 },
  { code: '340000', name: '安徽省', wellCount: 256, overminingRate: 22.3, avgSubsidenceRate: 10.5, warningCount: 5, cumulativeSubsidence: 85.6 },
  { code: '350000', name: '福建省', wellCount: 186, overminingRate: 12.8, avgSubsidenceRate: 6.2, warningCount: 2, cumulativeSubsidence: 38.5 },
  { code: '360000', name: '江西省', wellCount: 168, overminingRate: 10.5, avgSubsidenceRate: 4.8, warningCount: 1, cumulativeSubsidence: 28.6 },
  { code: '370000', name: '山东省', wellCount: 568, overminingRate: 32.5, avgSubsidenceRate: 18.6, warningCount: 15, cumulativeSubsidence: 168.5 },
  { code: '410000', name: '河南省', wellCount: 425, overminingRate: 28.8, avgSubsidenceRate: 15.8, warningCount: 12, cumulativeSubsidence: 135.2 },
  { code: '420000', name: '湖北省', wellCount: 235, overminingRate: 15.6, avgSubsidenceRate: 7.5, warningCount: 3, cumulativeSubsidence: 55.8 },
  { code: '430000', name: '湖南省', wellCount: 205, overminingRate: 12.2, avgSubsidenceRate: 5.8, warningCount: 2, cumulativeSubsidence: 42.1 },
  { code: '440000', name: '广东省', wellCount: 286, overminingRate: 18.5, avgSubsidenceRate: 9.2, warningCount: 4, cumulativeSubsidence: 68.5 },
  { code: '450000', name: '广西壮族自治区', wellCount: 156, overminingRate: 8.5, avgSubsidenceRate: 3.8, warningCount: 1, cumulativeSubsidence: 22.5 },
  { code: '460000', name: '海南省', wellCount: 86, overminingRate: 5.2, avgSubsidenceRate: 2.1, warningCount: 0, cumulativeSubsidence: 12.8 },
  { code: '500000', name: '重庆市', wellCount: 142, overminingRate: 15.2, avgSubsidenceRate: 6.8, warningCount: 3, cumulativeSubsidence: 48.5 },
  { code: '510000', name: '四川省', wellCount: 268, overminingRate: 12.8, avgSubsidenceRate: 5.6, warningCount: 2, cumulativeSubsidence: 38.2 },
  { code: '520000', name: '贵州省', wellCount: 118, overminingRate: 8.2, avgSubsidenceRate: 3.5, warningCount: 1, cumulativeSubsidence: 25.6 },
  { code: '530000', name: '云南省', wellCount: 175, overminingRate: 10.5, avgSubsidenceRate: 4.8, warningCount: 2, cumulativeSubsidence: 32.5 },
  { code: '540000', name: '西藏自治区', wellCount: 52, overminingRate: 2.1, avgSubsidenceRate: 0.8, warningCount: 0, cumulativeSubsidence: 5.2 },
  { code: '610000', name: '陕西省', wellCount: 225, overminingRate: 22.8, avgSubsidenceRate: 12.5, warningCount: 6, cumulativeSubsidence: 88.6 },
  { code: '620000', name: '甘肃省', wellCount: 158, overminingRate: 18.5, avgSubsidenceRate: 8.6, warningCount: 3, cumulativeSubsidence: 58.2 },
  { code: '630000', name: '青海省', wellCount: 86, overminingRate: 6.5, avgSubsidenceRate: 2.8, warningCount: 1, cumulativeSubsidence: 18.5 },
  { code: '640000', name: '宁夏回族自治区', wellCount: 125, overminingRate: 25.6, avgSubsidenceRate: 14.2, warningCount: 4, cumulativeSubsidence: 95.8 },
  { code: '650000', name: '新疆维吾尔自治区', wellCount: 195, overminingRate: 20.2, avgSubsidenceRate: 9.5, warningCount: 4, cumulativeSubsidence: 65.8 }
]

export const getOverviewStats = () => {
  const totalWells = monitoringWells.length
  const activeWells = monitoringWells.filter(w => w.status === 'active').length
  const totalWarnings = warnings.length
  const pendingWarnings = warnings.filter(w => w.status === 'pending').length
  const totalSubsidence = provinceStats.reduce((sum, p) => sum + p.cumulativeSubsidence, 0)
  const avgOverminingRate = provinceStats.reduce((sum, p) => sum + p.overminingRate, 0) / provinceStats.length
  const totalPlans = miningPlans.length
  const totalReports = diagnosisReports.length

  return {
    totalWells,
    activeWells,
    totalWarnings,
    pendingWarnings,
    totalSubsidence: Math.round(totalSubsidence * 100) / 100,
    avgOverminingRate: Math.round(avgOverminingRate * 100) / 100,
    totalPlans,
    totalReports
  }
}
