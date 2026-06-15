export interface User {
  id: string;
  username: string;
  password: string;
  name: string;
  role: 'national' | 'provincial' | 'municipal' | 'station';
  region: string;
  regionCode: string;
  phone: string;
  email: string;
  avatar: string;
}

export interface MonitoringWell {
  id: string;
  code: string;
  name: string;
  province: string;
  city: string;
  district: string;
  address: string;
  longitude: number;
  latitude: number;
  aquiferType: '浅层潜水' | '深层承压水' | '岩溶水';
  depth: number;
  waterLevelMin: number;
  waterLevelMax: number;
  warningThreshold: number;
  constructionDate: string;
  status: '正常' | '维护中' | '停用';
  manager: string;
  phone: string;
}

export interface WaterLevelRecord {
  id: string;
  wellId: string;
  wellCode: string;
  wellName: string;
  province: string;
  date: string;
  waterLevel: number;
  temperature: number;
  conductivity: number;
  ph: number;
  trend: 'rising' | 'falling' | 'stable';
}

export interface SubsidenceRecord {
  id: string;
  stationId: string;
  stationName: string;
  province: string;
  city: string;
  longitude: number;
  latitude: number;
  month: string;
  cumulativeSubsidence: number;
  monthlySubsidence: number;
  annualRate: number;
}

export interface Warning {
  id: string;
  type: 'water_level' | 'subsidence';
  level: 'yellow' | 'orange' | 'red';
  title: string;
  description: string;
  province: string;
  city: string;
  relatedWellId?: string;
  relatedStationId?: string;
  value: number;
  threshold: number;
  status: 'pending' | 'confirmed' | 'processing' | 'resolved';
  reportTime: string;
  confirmTime?: string;
  resolveTime?: string;
  handler?: string;
  remark?: string;
}

export interface Approval {
  id: string;
  type: 'mining_permit' | 'well_construction' | 'plan_approval' | 'emergency_response';
  title: string;
  applicant: string;
  applicantUnit: string;
  province: string;
  city: string;
  submitTime: string;
  status: 'draft' | 'submitted' | 'reviewing' | 'approved' | 'rejected';
  currentStage: number;
  totalStages: number;
  stages: ApprovalStage[];
  content: string;
  attachments: string[];
}

export interface ApprovalStage {
  name: string;
  handler: string;
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  time?: string;
  comment?: string;
}

export interface MiningPlan {
  id: string;
  year: number;
  province: string;
  district: string;
  plannedExtraction: number;
  actualExtraction: number;
  allowedExtraction: number;
  overExtractionRate: number;
  aquiferType: string;
  wellCount: number;
  status: 'draft' | 'approved' | 'executing' | 'completed';
  startDate: string;
  endDate: string;
  responsibleUnit: string;
  supervisor: string;
}

export interface DiagnosisReport {
  id: string;
  title: string;
  reportType: 'weekly' | 'monthly' | 'quarterly' | 'annual';
  startDate: string;
  endDate: string;
  region: string;
  regionType: 'national' | 'provincial' | 'municipal';
  summary: string;
  wellCount: number;
  abnormalWellCount: number;
  averageWaterLevel: number;
  waterLevelChange: number;
  subsidenceCount: number;
  warningCount: number;
  keyIssues: string[];
  recommendations: string[];
  author: string;
  createTime: string;
  status: 'draft' | 'submitted' | 'approved';
}

export interface ProvinceStat {
  id: string;
  province: string;
  provinceCode: string;
  wellCount: number;
  averageWaterLevel: number;
  waterLevelChange: number;
  overExtractionRate: number;
  subsidenceRate: number;
  subsidenceArea: number;
  warningCount: number;
  grade: 'normal' | 'mild' | 'moderate' | 'severe';
}

const rand = (min: number, max: number, decimals: number = 2) => {
  return Number((Math.random() * (max - min) + min).toFixed(decimals));
};

const randInt = (min: number, max: number) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

const pick = <T>(arr: T[]): T => {
  return arr[Math.floor(Math.random() * arr.length)];
};

const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

const addMonths = (date: Date, months: number): Date => {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
};

export const users: User[] = [
  {
    id: 'u001',
    username: 'admin',
    password: '123456',
    name: '国家管理员',
    role: 'national',
    region: '全国',
    regionCode: '000000',
    phone: '13800000001',
    email: 'admin@gwmo.gov.cn',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin',
  },
  {
    id: 'u002',
    username: 'hebei_admin',
    password: '123456',
    name: '河北省管理员',
    role: 'provincial',
    region: '河北省',
    regionCode: '130000',
    phone: '13800000002',
    email: 'hebei@gwmo.gov.cn',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=hebei',
  },
  {
    id: 'u003',
    username: 'handan_admin',
    password: '123456',
    name: '邯郸市管理员',
    role: 'municipal',
    region: '邯郸市',
    regionCode: '130400',
    phone: '13800000003',
    email: 'handan@gwmo.gov.cn',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=handan',
  },
  {
    id: 'u004',
    username: 'station01',
    password: '123456',
    name: '邯郸监测站',
    role: 'station',
    region: '邯郸监测站',
    regionCode: '130401001',
    phone: '13800000004',
    email: 'station01@gwmo.gov.cn',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=station01',
  },
];

const provinces = [
  { name: '河北省', code: '130000', cities: ['石家庄市', '唐山市', '邯郸市', '保定市', '沧州市', '廊坊市'], lngRange: [113.5, 119.8], latRange: [36.0, 42.6] },
  { name: '山东省', code: '370000', cities: ['济南市', '青岛市', '淄博市', '德州市', '聊城市', '菏泽市'], lngRange: [114.8, 122.7], latRange: [34.4, 38.4] },
  { name: '河南省', code: '410000', cities: ['郑州市', '洛阳市', '安阳市', '新乡市', '濮阳市', '商丘市'], lngRange: [110.4, 116.6], latRange: [31.4, 36.4] },
  { name: '江苏省', code: '320000', cities: ['南京市', '徐州市', '连云港市', '淮安市', '盐城市', '宿迁市'], lngRange: [116.4, 121.9], latRange: [30.8, 35.1] },
  { name: '山西省', code: '140000', cities: ['太原市', '大同市', '运城市', '临汾市', '晋中市', '长治市'], lngRange: [110.2, 114.6], latRange: [34.5, 40.7] },
  { name: '陕西省', code: '610000', cities: ['西安市', '咸阳市', '宝鸡市', '渭南市', '延安市', '榆林市'], lngRange: [105.3, 111.2], latRange: [31.7, 39.6] },
  { name: '北京市', code: '110000', cities: ['东城区', '西城区', '朝阳区', '海淀区', '丰台区', '通州区'], lngRange: [115.4, 117.5], latRange: [39.4, 41.1] },
  { name: '天津市', code: '120000', cities: ['和平区', '河东区', '河西区', '南开区', '武清区', '滨海新区'], lngRange: [116.7, 118.1], latRange: [38.6, 40.2] },
];

const aquiferTypes: ('浅层潜水' | '深层承压水' | '岩溶水')[] = ['浅层潜水', '深层承压水', '岩溶水'];

const generateMonitoringWells = (): MonitoringWell[] => {
  const wells: MonitoringWell[] = [];
  let id = 1;

  provinces.forEach((prov, pIdx) => {
    const wellCount = randInt(5, 6);
    for (let i = 0; i < wellCount; i++) {
      const city = pick(prov.cities);
      const aquiferType = pick(aquiferTypes);
      const baseLng = rand(prov.lngRange[0], prov.lngRange[1], 6);
      const baseLat = rand(prov.latRange[0], prov.latRange[1], 6);
      const depth = aquiferType === '浅层潜水' ? rand(20, 80, 1) : aquiferType === '深层承压水' ? rand(200, 800, 1) : rand(100, 500, 1);
      const waterLevelMin = aquiferType === '浅层潜水' ? rand(3, 15, 2) : aquiferType === '深层承压水' ? rand(30, 80, 2) : rand(15, 50, 2);
      const waterLevelMax = waterLevelMin + rand(5, 20, 2);

      wells.push({
        id: `w${String(id).padStart(4, '0')}`,
        code: `GW-${prov.code}-${String(id).padStart(5, '0')}`,
        name: `${city}${randInt(1, 99)}号监测井`,
        province: prov.name,
        city: city,
        district: pick(['区1', '区2', '区3', '经济开发区', '高新技术开发区']),
        address: `${city}XX路${randInt(1, 999)}号`,
        longitude: baseLng,
        latitude: baseLat,
        aquiferType: aquiferType,
        depth: depth,
        waterLevelMin: waterLevelMin,
        waterLevelMax: waterLevelMax,
        warningThreshold: waterLevelMin - rand(1, 3, 2),
        constructionDate: formatDate(new Date(randInt(2005, 2023), randInt(0, 11), randInt(1, 28))),
        status: Math.random() > 0.1 ? '正常' : Math.random() > 0.5 ? '维护中' : '停用',
        manager: pick(['张三', '李四', '王五', '赵六', '钱七', '孙八']),
        phone: `138${String(randInt(10000000, 99999999))}`,
      });
      id++;
    }
  });

  return wells;
};

export const monitoringWells: MonitoringWell[] = generateMonitoringWells();

const generateWaterLevelRecords = (): WaterLevelRecord[] => {
  const records: WaterLevelRecord[] = [];
  const today = new Date();
  let recordId = 1;

  monitoringWells.forEach((well) => {
    const hasDecliningTrend = Math.random() > 0.6;
    const baseLevel = rand(well.waterLevelMin + 2, well.waterLevelMax - 2, 2);
    let currentLevel = baseLevel;

    for (let d = 89; d >= 0; d--) {
      const date = addDays(today, -d);
      const dailyChange = hasDecliningTrend
        ? rand(-0.15, 0.05, 3)
        : rand(-0.08, 0.08, 3);

      currentLevel = Number((currentLevel + dailyChange).toFixed(2));

      if (currentLevel > well.waterLevelMax) currentLevel = well.waterLevelMax - rand(0.1, 1, 2);
      if (currentLevel < well.waterLevelMin - 5) currentLevel = well.waterLevelMin - rand(0, 2, 2);

      const trend = dailyChange > 0.02 ? 'rising' : dailyChange < -0.02 ? 'falling' : 'stable';

      records.push({
        id: `r${String(recordId).padStart(6, '0')}`,
        wellId: well.id,
        wellCode: well.code,
        wellName: well.name,
        province: well.province,
        date: formatDate(date),
        waterLevel: currentLevel,
        temperature: rand(10, 20, 1),
        conductivity: rand(400, 1200, 0),
        ph: rand(6.8, 8.2, 2),
        trend: trend,
      });
      recordId++;
    }
  });

  return records;
};

export const waterLevelRecords: WaterLevelRecord[] = generateWaterLevelRecords();

const subsidenceStations = [
  { name: '石家庄沉降监测站', province: '河北省', city: '石家庄市', lng: 114.5, lat: 38.0 },
  { name: '邯郸沉降监测站', province: '河北省', city: '邯郸市', lng: 114.5, lat: 36.6 },
  { name: '济南沉降监测站', province: '山东省', city: '济南市', lng: 117.0, lat: 36.7 },
  { name: '德州沉降监测站', province: '山东省', city: '德州市', lng: 116.3, lat: 37.4 },
  { name: '郑州沉降监测站', province: '河南省', city: '郑州市', lng: 113.7, lat: 34.8 },
  { name: '安阳沉降监测站', province: '河南省', city: '安阳市', lng: 114.4, lat: 36.1 },
  { name: '太原沉降监测站', province: '山西省', city: '太原市', lng: 112.5, lat: 37.9 },
  { name: '大同沉降监测站', province: '山西省', city: '大同市', lng: 113.3, lat: 40.1 },
  { name: '西安沉降监测站', province: '陕西省', city: '西安市', lng: 108.9, lat: 34.3 },
  { name: '天津沉降监测站', province: '天津市', city: '天津市', lng: 117.2, lat: 39.1 },
];

const generateSubsidenceRecords = (): SubsidenceRecord[] => {
  const records: SubsidenceRecord[] = [];
  const today = new Date();
  let recordId = 1;

  subsidenceStations.forEach((station) => {
    const annualRate = rand(10, 50, 1);
    let cumulative = rand(100, 800, 1);

    for (let m = 11; m >= 0; m--) {
      const monthDate = addMonths(today, -m);
      const monthlySubsidence = Number((annualRate / 12 + rand(-1, 1, 2)).toFixed(2));
      cumulative = Number((cumulative + monthlySubsidence).toFixed(2));

      records.push({
        id: `s${String(recordId).padStart(4, '0')}`,
        stationId: `st${String(subsidenceStations.indexOf(station) + 1).padStart(3, '0')}`,
        stationName: station.name,
        province: station.province,
        city: station.city,
        longitude: station.lng + rand(-0.2, 0.2, 4),
        latitude: station.lat + rand(-0.2, 0.2, 4),
        month: `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`,
        cumulativeSubsidence: cumulative,
        monthlySubsidence: monthlySubsidence,
        annualRate: annualRate,
      });
      recordId++;
    }
  });

  return records;
};

export const subsidenceRecords: SubsidenceRecord[] = generateSubsidenceRecords();

const warningTitles = {
  water_level: [
    '地下水位持续下降预警',
    '水位超警戒阈值预警',
    '含水层水位异常预警',
    '水位快速下降预警',
  ],
  subsidence: [
    '地面沉降速率超标预警',
    '累计沉降量超限预警',
    '沉降异常加速预警',
    '区域沉降扩展预警',
  ],
};

const warningDescriptions = {
  water_level: [
    '该监测井水位连续多日呈下降趋势，已接近或超过警戒水位，需密切关注并采取应急措施。',
    '监测数据显示水位已低于预设阈值，可能影响周边供水安全，建议开展现场核查。',
    '含水层水位出现异常波动，需排查是否存在违规开采情况。',
    '水位下降速率超过正常范围，存在引发地质灾害的风险。',
  ],
  subsidence: [
    '该监测点沉降速率超出安全范围，可能对基础设施造成影响，建议加强监测频次。',
    '累计沉降量已超过预警值，需评估对周边建筑和管线的影响。',
    '沉降速率较上月显著增加，存在地面塌陷风险，应启动应急调查。',
    '沉降范围呈扩大趋势，需开展区域排查并采取防控措施。',
  ],
};

const generateWarnings = (): Warning[] => {
  const warnings: Warning[] = [];
  const statuses: ('pending' | 'confirmed' | 'processing' | 'resolved')[] = ['pending', 'confirmed', 'processing', 'resolved'];
  const levels: ('yellow' | 'orange' | 'red')[] = ['yellow', 'orange', 'red'];
  const today = new Date();

  const warningConfigs = [
    { type: 'water_level' as const, province: '河北省', wellIdx: 0 },
    { type: 'water_level' as const, province: '河北省', wellIdx: 3 },
    { type: 'water_level' as const, province: '山东省', wellIdx: 6 },
    { type: 'water_level' as const, province: '河南省', wellIdx: 12 },
    { type: 'subsidence' as const, province: '河北省', stationIdx: 0 },
    { type: 'subsidence' as const, province: '山东省', stationIdx: 2 },
    { type: 'subsidence' as const, province: '河南省', stationIdx: 4 },
    { type: 'subsidence' as const, province: '河北省', stationIdx: 1 },
  ];

  warningConfigs.forEach((cfg, idx) => {
    const titleList = warningTitles[cfg.type];
    const descList = warningDescriptions[cfg.type];
    const status = statuses[idx % statuses.length];
    const level = levels[idx % levels.length];
    const reportTime = addDays(today, -randInt(1, 30));

    const relatedWell = cfg.type === 'water_level' ? monitoringWells.filter(w => w.province === cfg.province)[cfg.wellIdx % monitoringWells.filter(w => w.province === cfg.province).length] : null;
    const relatedStation = cfg.type === 'subsidence' ? subsidenceStations[cfg.stationIdx] : null;

    const threshold = cfg.type === 'water_level' ? (relatedWell?.warningThreshold || 10) : 30;
    const value = cfg.type === 'water_level' ? threshold - rand(0.5, 3, 2) : threshold + rand(2, 15, 1);

    warnings.push({
      id: `warn${String(idx + 1).padStart(4, '0')}`,
      type: cfg.type,
      level: level,
      title: titleList[idx % titleList.length],
      description: descList[idx % descList.length],
      province: cfg.province,
      city: relatedWell?.city || relatedStation?.city || '',
      relatedWellId: relatedWell?.id,
      relatedStationId: relatedStation ? `st${String(cfg.stationIdx + 1).padStart(3, '0')}` : undefined,
      value: value,
      threshold: threshold,
      status: status,
      reportTime: reportTime.toISOString(),
      confirmTime: status !== 'pending' ? addDays(reportTime, randInt(1, 3)).toISOString() : undefined,
      resolveTime: status === 'resolved' ? addDays(reportTime, randInt(5, 15)).toISOString() : undefined,
      handler: status !== 'pending' ? pick(['张工程师', '李主任', '王科长', '赵专家']) : undefined,
      remark: status === 'resolved' ? '已采取措施，情况稳定' : status === 'processing' ? '正在调查处理中' : undefined,
    });
  });

  return warnings;
};

export const warnings: Warning[] = generateWarnings();

const generateApprovals = (): Approval[] => {
  const types: Approval['type'][] = ['mining_permit', 'well_construction', 'plan_approval', 'emergency_response', 'mining_permit'];
  const statuses: Approval['status'][] = ['draft', 'submitted', 'reviewing', 'approved', 'rejected'];
  const applicants = ['河北水务集团', '山东水文局', '河南地质勘察院', '石家庄供水公司', '邯郸矿务局'];
  const titles = [
    '关于邯郸市新增地下水开采许可的申请',
    '关于济南市新建深层监测井的审批',
    '关于郑州市2026年度地下水开采计划的批复申请',
    '关于安阳市地面沉降应急处置方案的审批',
    '关于唐山市超采区综合治理项目许可申请',
  ];

  return types.map((type, idx) => {
    const status = statuses[idx];
    const currentStage = status === 'draft' ? 0 : status === 'submitted' ? 1 : status === 'reviewing' ? 2 : status === 'approved' ? 4 : 3;

    const stageTemplates = ['提交申请', '市级初审', '省级复核', '专家评审', '最终审批'];
    const stages: ApprovalStage[] = stageTemplates.map((name, sIdx) => {
      let stageStatus: ApprovalStage['status'] = 'pending';
      if (sIdx + 1 < currentStage) stageStatus = 'completed';
      else if (sIdx + 1 === currentStage) stageStatus = status === 'rejected' ? 'rejected' : 'processing';

      return {
        name: name,
        handler: pick(['市水务局', '省水利厅', '专家组', '审批办', '主管部门']),
        status: stageStatus,
        time: stageStatus === 'completed' ? formatDate(addDays(new Date(), -randInt(5, 20))) : undefined,
        comment: stageStatus === 'completed' ? '同意，提交下一阶段' : stageStatus === 'rejected' ? '材料不完整，需补充' : undefined,
      };
    });

    return {
      id: `app${String(idx + 1).padStart(4, '0')}`,
      type: type,
      title: titles[idx],
      applicant: pick(['张三', '李四', '王五', '赵六']),
      applicantUnit: applicants[idx],
      province: pick(['河北省', '山东省', '河南省', '山西省']),
      city: pick(['石家庄市', '邯郸市', '济南市', '郑州市', '太原市']),
      submitTime: addDays(new Date(), -randInt(10, 40)).toISOString(),
      status: status,
      currentStage: currentStage,
      totalStages: 5,
      stages: stages,
      content: `本申请涉及${titles[idx]}。申请单位已按照相关规定完成前期准备工作，现提交审批。详细内容见附件。`,
      attachments: ['申请表.pdf', '技术方案.docx', '位置图.jpg', '环评报告.pdf'],
    };
  });
};

export const approvals: Approval[] = generateApprovals();

const hebeiDistricts = ['石家庄超采区', '邯郸超采区', '保定超采区', '廊坊超采区', '沧州超采区', '衡水超采区', '邢台超采区', '唐山岩溶区'];

const generateMiningPlans = (): MiningPlan[] => {
  const plans: MiningPlan[] = [];
  let id = 1;

  hebeiDistricts.forEach((district) => {
    const planned = rand(1000, 5000, 0);
    const allowed = planned * rand(0.7, 1.0, 2);
    const actual = allowed * rand(0.9, 1.3, 2);
    const overExtractionRate = actual > allowed ? Number(((actual - allowed) / allowed * 100).toFixed(1)) : 0;

    plans.push({
      id: `mp${String(id).padStart(4, '0')}`,
      year: 2026,
      province: '河北省',
      district: district,
      plannedExtraction: planned,
      actualExtraction: Number(actual.toFixed(0)),
      allowedExtraction: Number(allowed.toFixed(0)),
      overExtractionRate: overExtractionRate,
      aquiferType: pick(aquiferTypes),
      wellCount: randInt(20, 150),
      status: pick(['approved', 'executing', 'executing', 'draft']),
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      responsibleUnit: `${district}水资源管理办公室`,
      supervisor: pick(['王主任', '李局长', '张科长', '刘处长']),
    });
    id++;
  });

  return plans;
};

export const miningPlans: MiningPlan[] = generateMiningPlans();

const generateDiagnosisReports = (): DiagnosisReport[] => {
  const regions = [
    { name: '全国', type: 'national' as const },
    { name: '华北地区', type: 'national' as const },
    { name: '河北省', type: 'provincial' as const },
    { name: '邯郸市', type: 'municipal' as const },
  ];
  const reportTitles = [
    '全国地下水监测周报',
    '华北平原地下水超采综合治理周报',
    '河北省地下水动态分析周报',
    '邯郸市地下水监测与地面沉降周报',
  ];

  return regions.map((region, idx) => {
    const today = new Date();
    const endDate = addDays(today, -idx * 7 - 1);
    const startDate = addDays(endDate, -6);
    const wellCount = randInt(50, 500);
    const abnormalWellCount = randInt(3, Math.floor(wellCount * 0.15));
    const avgLevel = rand(15, 45, 2);
    const change = rand(-3, 0.5, 2);

    return {
      id: `dr${String(idx + 1).padStart(4, '0')}`,
      title: reportTitles[idx],
      reportType: 'weekly',
      startDate: formatDate(startDate),
      endDate: formatDate(endDate),
      region: region.name,
      regionType: region.type,
      summary: `本周${region.name}地下水水位总体${change < 0 ? '呈下降趋势' : '保持稳定'}，平均水位${avgLevel}米，较上周${change < 0 ? '下降' : '上升'}${Math.abs(change)}米。发现异常监测井${abnormalWellCount}眼，发布预警${randInt(1, 5)}次。`,
      wellCount: wellCount,
      abnormalWellCount: abnormalWellCount,
      averageWaterLevel: avgLevel,
      waterLevelChange: change,
      subsidenceCount: randInt(0, 10),
      warningCount: randInt(1, 8),
      keyIssues: [
        '部分超采区地下水位持续下降',
        '个别监测井数据传输异常',
        '沉降速率呈加速趋势',
        '区域水位不均衡问题突出',
      ].slice(0, randInt(2, 4)),
      recommendations: [
        '加强超采区监测频次',
        '加快推进关停自备井工作',
        '开展地下水人工回补试点',
        '完善地面沉降监测网络',
        '加强部门联动与信息共享',
      ].slice(0, randInt(2, 4)),
      author: pick(['监测中心', '分析室', '诊断组', '专家委员会']),
      createTime: addDays(endDate, 1).toISOString(),
      status: pick(['approved', 'approved', 'submitted']),
    };
  });
};

export const diagnosisReports: DiagnosisReport[] = generateDiagnosisReports();

const allProvinces = [
  { name: '北京市', code: '110000' },
  { name: '天津市', code: '120000' },
  { name: '河北省', code: '130000' },
  { name: '山西省', code: '140000' },
  { name: '内蒙古自治区', code: '150000' },
  { name: '辽宁省', code: '210000' },
  { name: '吉林省', code: '220000' },
  { name: '黑龙江省', code: '230000' },
  { name: '上海市', code: '310000' },
  { name: '江苏省', code: '320000' },
  { name: '浙江省', code: '330000' },
  { name: '安徽省', code: '340000' },
  { name: '福建省', code: '350000' },
  { name: '江西省', code: '360000' },
  { name: '山东省', code: '370000' },
  { name: '河南省', code: '410000' },
  { name: '湖北省', code: '420000' },
  { name: '湖南省', code: '430000' },
  { name: '广东省', code: '440000' },
  { name: '广西壮族自治区', code: '450000' },
  { name: '海南省', code: '460000' },
  { name: '重庆市', code: '500000' },
  { name: '四川省', code: '510000' },
  { name: '贵州省', code: '520000' },
  { name: '云南省', code: '530000' },
  { name: '西藏自治区', code: '540000' },
  { name: '陕西省', code: '610000' },
  { name: '甘肃省', code: '620000' },
  { name: '青海省', code: '630000' },
  { name: '宁夏回族自治区', code: '640000' },
  { name: '新疆维吾尔自治区', code: '650000' },
];

const generateProvinceStats = (): ProvinceStat[] => {
  return allProvinces.map((prov, idx) => {
    const isNorthChina = ['北京市', '天津市', '河北省', '山西省', '山东省', '河南省', '陕西省', '江苏省', '安徽省'].includes(prov.name);
    const overExtractionRate = isNorthChina ? rand(15, 60, 1) : rand(0, 25, 1);
    const subsidenceRate = isNorthChina ? rand(15, 45, 1) : rand(5, 20, 1);
    let grade: ProvinceStat['grade'] = 'normal';
    if (overExtractionRate > 40 || subsidenceRate > 35) grade = 'severe';
    else if (overExtractionRate > 25 || subsidenceRate > 25) grade = 'moderate';
    else if (overExtractionRate > 10 || subsidenceRate > 15) grade = 'mild';

    return {
      id: `ps${String(idx + 1).padStart(4, '0')}`,
      province: prov.name,
      provinceCode: prov.code,
      wellCount: isNorthChina ? randInt(80, 300) : randInt(20, 150),
      averageWaterLevel: rand(10, 60, 2),
      waterLevelChange: isNorthChina ? rand(-5, 0.5, 2) : rand(-2, 2, 2),
      overExtractionRate: overExtractionRate,
      subsidenceRate: subsidenceRate,
      subsidenceArea: isNorthChina ? rand(500, 8000, 0) : rand(0, 500, 0),
      warningCount: isNorthChina ? randInt(2, 15) : randInt(0, 5),
      grade: grade,
    };
  });
};

export const provinceStats: ProvinceStat[] = generateProvinceStats();

export default {
  users,
  monitoringWells,
  waterLevelRecords,
  subsidenceRecords,
  warnings,
  approvals,
  miningPlans,
  diagnosisReports,
  provinceStats,
};
