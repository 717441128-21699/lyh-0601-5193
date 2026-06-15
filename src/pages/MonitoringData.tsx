import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Download,
  Filter,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Thermometer,
  Droplets,
  Activity,
  X,
  Calendar,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import * as echarts from 'echarts';
import DataTable, { type Column } from '@/components/ui/DataTable';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { wellsApi } from '@/services/api';

interface WellWithLatest {
  id: string;
  code: string;
  name: string;
  province: string;
  city: string;
  district: string;
  regionCode: string;
  aquifer: string;
  aquiferType: string;
  longitude: number;
  latitude: number;
  depth: number;
  status: string;
  address: string;
  manager: string;
  phone: string;
  constructionDate: string;
  waterLevelMin: number;
  waterLevelMax: number;
  warningThreshold: number;
  latestLevel: number;
  latestDepth: number;
  latestTemp: number;
  latestTime: string;
  [key: string]: unknown;
}

const provinces = [
  { name: '全部', code: '' },
  { name: '河北省', code: '130000' },
  { name: '山东省', code: '370000' },
  { name: '河南省', code: '410000' },
  { name: '江苏省', code: '320000' },
  { name: '山西省', code: '140000' },
  { name: '陕西省', code: '610000' },
  { name: '北京市', code: '110000' },
  { name: '天津市', code: '120000' },
];

const aquiferTypes = [
  { name: '全部', value: '' },
  { name: '浅层潜水', value: '浅层潜水' },
  { name: '深层承压水', value: '深层承压水' },
  { name: '岩溶水', value: '岩溶水' },
];

export default function MonitoringData() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const trendRef = useRef<HTMLDivElement>(null);
  const [selectedWell, setSelectedWell] = useState<WellWithLatest | null>(null);
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const [aquifer, setAquifer] = useState('');
  const [searchCode, setSearchCode] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [monitoringWells, setMonitoringWells] = useState<WellWithLatest[]>([]);
  const [loading, setLoading] = useState(true);
  const [wellHistory, setWellHistory] = useState<Array<{ id?: string; wellId?: string; date: string; waterLevel: number; temperature: number }>>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    const loadWells = async () => {
      setMonitoringWells([]);
      setSelectedWell(null);
      setWellHistory([]);

      setLoading(true);
      try {
        const params: Record<string, string> = {};
        if (user && user.role !== 'national') {
          params.regionCode = user.regionCode;
        }
        const res = await wellsApi.getWells(params);
        if (res.success && res.data) {
          setMonitoringWells(res.data as WellWithLatest[]);
        }
      } catch (error) {
        console.error('加载监测井数据失败:', error);
      } finally {
        setLoading(false);
      }
    };
    loadWells();
  }, [user?.id, user?.role, user?.regionCode]);

  useEffect(() => {
    if (!selectedWell || !trendRef.current) return;
    const loadHistory = async () => {
      setWellHistory([]);
      setHistoryLoading(true);
      try {
        const res = await wellsApi.getWaterLevels(selectedWell.id, { days: 90 });
        if (res.success && res.data) {
          setWellHistory(res.data.map((r: any) => ({
            date: r.timestamp?.slice(0, 10) || '',
            waterLevel: r.waterLevel,
            temperature: r.temperature,
            id: r.id,
            wellId: r.wellId
          })));
        }
      } catch (error) {
        console.error('加载水位历史失败:', error);
        setWellHistory([]);
      } finally {
        setHistoryLoading(false);
      }
    };
    loadHistory();
  }, [selectedWell?.id]);

  const cities = useMemo(() => {
    if (!province) return [{ name: '全部', value: '' }];
    const provName = provinces.find(p => p.code === province)?.name || province;
    const citiesSet = new Set(
      monitoringWells.filter((w) => w.province === provName).map((w) => w.city)
    );
    return [{ name: '全部', value: '' }, ...Array.from(citiesSet).map((c) => ({ name: c, value: c }))];
  }, [province, monitoringWells]);

  const wellsWithLatest = useMemo<WellWithLatest[]>(() => monitoringWells, [monitoringWells]);

  const filteredWells = useMemo(() => {
    return wellsWithLatest.filter((well) => {
      if (province) {
        const provName = provinces.find(p => p.code === province)?.name || province;
        if (well.province !== provName) return false;
      }
      if (city && well.city !== city) return false;
      if (aquifer && well.aquiferType !== aquifer) return false;
      if (searchCode && !well.code.toLowerCase().includes(searchCode.toLowerCase())) return false;
      return true;
    });
  }, [wellsWithLatest, province, city, aquifer, searchCode]);

  useEffect(() => {
    if (!trendRef.current || !selectedWell || wellHistory.length === 0) return;

    const chart = echarts.init(trendRef.current, 'dark');
    const records = wellHistory.sort((a, b) => a.date.localeCompare(b.date));

    const dates = records.map((r) => r.date);
    const levels = records.map((r) => r.waterLevel);
    const depths = records.map((r) => selectedWell.depth - r.waterLevel);

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
      },
      legend: {
        data: ['水位', '埋深'],
        textStyle: { color: '#94A3B8' },
        top: 0,
      },
      grid: { left: 60, right: 60, top: 40, bottom: 50 },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false,
        axisLabel: {
          color: '#64748B',
          formatter: (value: string) => value.slice(5),
          interval: Math.floor(dates.length / 8),
        },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: [
        {
          type: 'value',
          name: '水位 (m)',
          nameTextStyle: { color: '#64748B' },
          axisLabel: { color: '#64748B' },
          splitLine: { lineStyle: { color: '#1E293B' } },
        },
        {
          type: 'value',
          name: '埋深 (m)',
          nameTextStyle: { color: '#64748B' },
          axisLabel: { color: '#64748B' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: '水位',
          type: 'line',
          data: levels,
          smooth: true,
          lineStyle: { color: '#1A86FF', width: 2.5 },
          itemStyle: { color: '#1A86FF' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(26, 134, 255, 0.3)' },
              { offset: 1, color: 'rgba(26, 134, 255, 0.02)' },
            ]),
          },
          markLine: {
            silent: true,
            lineStyle: { color: '#E53935', type: 'dashed' },
            data: [{ yAxis: selectedWell.warningThreshold, name: '预警阈值' }],
            label: { formatter: '预警值', color: '#E53935' },
          },
        },
        {
          name: '埋深',
          type: 'line',
          yAxisIndex: 1,
          data: depths,
          smooth: true,
          lineStyle: { color: '#FF8C00', width: 2, type: 'dashed' },
          itemStyle: { color: '#FF8C00' },
          symbol: 'none',
        },
      ],
    });

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [selectedWell, wellHistory]);

  const handleExport = () => {
    const headers = ['井编号', '名称', '位置', '含水层', '预警阈值(m)', '当前水位(m)', '埋深(m)', '水温(°C)', '状态'];
    const rows = filteredWells.map((w) => [
      w.code || '-',
      w.name || '-',
      `${w.province || ''}${w.city || ''}`,
      w.aquiferType || '-',
      w.warningThreshold ? w.warningThreshold.toFixed(2) : '0.00',
      w.latestLevel ? w.latestLevel.toFixed(2) : '0.00',
      w.latestDepth ? w.latestDepth.toFixed(2) : '0.00',
      w.latestTemp ? w.latestTemp.toFixed(1) : '0.0',
      w.status || '-',
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `监测数据_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRowClick = (row: WellWithLatest) => {
    setSelectedWell(row);
  };

  const handleViewDetail = (wellId: string) => {
    navigate(`/monitoring/${wellId}`);
  };

  const columns: Column<WellWithLatest>[] = [
    { key: 'code', header: '井编号', sortable: true, width: '150px' },
    { key: 'name', header: '名称', sortable: true, width: '180px' },
    {
      key: 'location',
      header: '位置',
      sortable: true,
      accessor: (row) => (
        <div className="flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-primary-400" />
          <span>{row.province} {row.city}</span>
        </div>
      ),
    },
    {
      key: 'aquiferType',
      header: '含水层',
      sortable: true,
      accessor: (row) => (
        <span className={cn(
          'px-2 py-0.5 rounded text-xs',
          row.aquiferType === '浅层潜水' && 'bg-success-500/15 text-success-500',
          row.aquiferType === '深层承压水' && 'bg-primary-500/15 text-primary-400',
          row.aquiferType === '岩溶水' && 'bg-warning-500/15 text-warning-500',
        )}>
          {row.aquiferType}
        </span>
      ),
    },
    {
      key: 'latestLevel',
      header: '当前水位',
      sortable: true,
      align: 'right',
      accessor: (row) => (
        <span className="font-mono text-white">{row.latestLevel.toFixed(2)}<span className="text-dark-400 text-xs ml-0.5">m</span></span>
      ),
    },
    {
      key: 'warningThreshold',
      header: '预警阈值',
      sortable: true,
      align: 'right',
      accessor: (row) => (
        <span className={cn(
          'font-mono',
          row.latestLevel <= row.warningThreshold ? 'text-danger-400 font-semibold' : 'text-white'
        )}>
          {row.warningThreshold.toFixed(2)}<span className="text-dark-400 text-xs ml-0.5">m</span>
        </span>
      ),
    },
    {
      key: 'latestDepth',
      header: '埋深',
      sortable: true,
      align: 'right',
      accessor: (row) => (
        <span className="font-mono">{row.latestDepth.toFixed(2)}<span className="text-dark-400 text-xs ml-0.5">m</span></span>
      ),
    },
    {
      key: 'latestTemp',
      header: '水温',
      sortable: true,
      align: 'right',
      accessor: (row) => (
        <span className="font-mono">{row.latestTemp.toFixed(1)}<span className="text-dark-400 text-xs ml-0.5">°C</span></span>
      ),
    },
    {
      key: 'status',
      header: '状态',
      sortable: true,
      align: 'center',
      accessor: (row) => (
        <span className={cn(
          'px-2 py-0.5 rounded text-xs font-medium',
          row.status === '正常' && 'bg-success-500/15 text-success-500',
          row.status === '维护中' && 'bg-warning-500/15 text-warning-500',
          row.status === '停用' && 'bg-danger-500/15 text-danger-400',
        )}>
          {row.status}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen tech-bg">
      <div className="relative z-10 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">监测数据管理</h1>
            <p className="text-sm text-dark-400 mt-1">全国地下水监测井实时数据查询与管理</p>
          </div>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500/20 border border-primary-500/40 rounded-lg text-primary-400 hover:bg-primary-500/30 hover:border-primary-500/60 transition-all"
          >
            <Download className="w-4 h-4" />
            <span className="text-sm">导出数据</span>
          </button>
        </div>

        <div className="glow-border p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-primary-400" />
              <span className="text-sm font-medium text-white">筛选条件</span>
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="text-dark-400 hover:text-white transition-colors"
            >
              {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showFilters && (
            <div className="grid grid-cols-6 gap-4">
              <div>
                <label className="text-xs text-dark-400 mb-1.5 block">行政区 - 省</label>
                <select
                  value={province}
                  onChange={(e) => { setProvince(e.target.value); setCity(''); }}
                  className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                >
                  {provinces.map((p) => (
                    <option key={p.code} value={p.code ? p.name : ''}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-dark-400 mb-1.5 block">行政区 - 市</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                >
                  {cities.map((c) => (
                    <option key={c.value} value={c.value}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-dark-400 mb-1.5 block">含水层类型</label>
                <select
                  value={aquifer}
                  onChange={(e) => setAquifer(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                >
                  {aquiferTypes.map((a) => (
                    <option key={a.value} value={a.value}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-dark-400 mb-1.5 block">开始日期</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-dark-400 mb-1.5 block">结束日期</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-dark-400 mb-1.5 block">监测井编号</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                  <input
                    type="text"
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value)}
                    placeholder="输入井编号搜索"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm placeholder:text-dark-400 focus:outline-none focus:border-primary-500"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <DataTable<WellWithLatest>
          data={filteredWells}
          columns={columns}
          rowKey="id"
          searchable={false}
          pagination
          pageSize={10}
          onRowClick={handleRowClick}
          emptyText="暂无监测井数据"
          defaultSortKey="code"
          defaultSortOrder="asc"
        />
      </div>

      {selectedWell && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSelectedWell(null)}
          />
          <div className="relative w-[520px] h-full bg-dark-800 border-l border-dark-600 shadow-2xl overflow-y-auto animate-slide-in">
            <div className="sticky top-0 z-10 bg-dark-800/95 backdrop-blur border-b border-dark-600 p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">{selectedWell.name}</h2>
                  <p className="text-sm text-dark-400 mt-0.5">{selectedWell.code}</p>
                </div>
                <button
                  onClick={() => setSelectedWell(null)}
                  className="p-1.5 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-dark-700/50 rounded-lg p-3 border border-dark-600/50">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Droplets className="w-3.5 h-3.5 text-primary-400" />
                    <span className="text-xs text-dark-400">当前水位</span>
                  </div>
                  <p className="text-xl font-bold text-white font-mono">
                    {selectedWell.latestLevel.toFixed(2)}<span className="text-xs text-dark-400 font-normal ml-0.5">m</span>
                  </p>
                </div>
                <div className="bg-dark-700/50 rounded-lg p-3 border border-dark-600/50">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Activity className="w-3.5 h-3.5 text-warning-500" />
                    <span className="text-xs text-dark-400">埋深</span>
                  </div>
                  <p className="text-xl font-bold text-white font-mono">
                    {selectedWell.latestDepth.toFixed(2)}<span className="text-xs text-dark-400 font-normal ml-0.5">m</span>
                  </p>
                </div>
                <div className="bg-dark-700/50 rounded-lg p-3 border border-dark-600/50">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Thermometer className="w-3.5 h-3.5 text-danger-400" />
                    <span className="text-xs text-dark-400">水温</span>
                  </div>
                  <p className="text-xl font-bold text-white font-mono">
                    {selectedWell.latestTemp.toFixed(1)}<span className="text-xs text-dark-400 font-normal ml-0.5">°C</span>
                  </p>
                </div>
              </div>

              <div className="glow-border p-4">
                <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary-400" />
                  监测井基本信息
                </h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-dark-400">所在省份</span>
                    <span className="text-white">{selectedWell.province}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">所在城市</span>
                    <span className="text-white">{selectedWell.city}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">详细地址</span>
                    <span className="text-white">{selectedWell.address}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">含水层类型</span>
                    <span className="text-white">{selectedWell.aquiferType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">井深</span>
                    <span className="text-white font-mono">{selectedWell.depth}m</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">水位范围</span>
                    <span className="text-white font-mono">{selectedWell.waterLevelMin}~{selectedWell.waterLevelMax}m</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">预警阈值</span>
                    <span className="text-danger-400 font-mono">{selectedWell.warningThreshold}m</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">建设日期</span>
                    <span className="text-white">{selectedWell.constructionDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">负责人</span>
                    <span className="text-white">{selectedWell.manager}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">联系电话</span>
                    <span className="text-white">{selectedWell.phone}</span>
                  </div>
                  <div className="flex justify-between col-span-2">
                    <span className="text-dark-400">坐标</span>
                    <span className="text-white font-mono">
                      {selectedWell.longitude.toFixed(4)}°E, {selectedWell.latitude.toFixed(4)}°N
                    </span>
                  </div>
                </div>
              </div>

              <div className="glow-border p-4">
                <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary-400" />
                  90天水位趋势
                </h3>
                <div ref={trendRef} style={{ height: 260 }} />
              </div>

              <div className="glow-border p-4">
                <h3 className="text-sm font-semibold text-white mb-3">水文地质参数历史变化</h3>
                <div className="space-y-2.5">
                  {[
                    { label: '渗透系数', value: '5.23 m/d', change: '-0.12', unit: 'm/d' },
                    { label: '给水度', value: '0.18', change: '+0.01', unit: '' },
                    { label: '导水系数', value: '420.5 m²/d', change: '-8.3', unit: 'm²/d' },
                    { label: '储水系数', value: '0.00052', change: '+0.00003', unit: '' },
                  ].map((p) => (
                    <div key={p.label} className="flex items-center justify-between py-2 border-b border-dark-600/50 last:border-0">
                      <span className="text-sm text-dark-300">{p.label}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-white font-mono">{p.value}</span>
                        <span className={cn(
                          'text-xs font-mono',
                          p.change.startsWith('-') ? 'text-danger-400' : 'text-success-500'
                        )}>
                          {p.change}{p.unit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glow-border p-4">
                <h3 className="text-sm font-semibold text-white mb-3">最近数据采集记录</h3>
                <div className="space-y-2">
                  {wellHistory
                    .filter((r) => r.wellId === selectedWell.id)
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .slice(0, 5)
                    .map((r) => (
                      <div key={r.id || r.date} className="flex items-center justify-between py-2 px-3 bg-dark-700/30 rounded-lg">
                        <span className="text-xs text-dark-400">{r.date}</span>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="text-primary-400 font-mono">水位 {r.waterLevel.toFixed(2)}m</span>
                          <span className="text-warning-500 font-mono">水温 {r.temperature.toFixed(1)}°C</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <button
                onClick={() => handleViewDetail(selectedWell.id)}
                className="w-full py-3 bg-primary-500/20 border border-primary-500/40 rounded-lg text-primary-400 hover:bg-primary-500/30 transition-all flex items-center justify-center gap-2"
              >
                <span>查看完整详情</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slide-in {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
