import { useState, useEffect, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  TrendingDown,
  MapPin,
  Activity,
  ChevronRight,
} from 'lucide-react';
import * as echarts from 'echarts';
import type { ProvinceStat, MonitoringWell, WaterLevelRecord, SubsidenceRecord, Warning } from '@shared/types';
import { useAuthStore } from '@/store/authStore';
import RegionDetailModal from '@/components/RegionDetailModal';
import StatCard from '@/components/ui/StatCard';
import { wellsApi, warningsApi, reportsApi, approvalsApi, plansApi, statsApi, subsidenceApi } from '@/services/api';

const provinceCoords: Record<string, [number, number]> = {
  '北京市': [116.4, 39.9],
  '天津市': [117.2, 39.1],
  '河北省': [114.5, 38.0],
  '山西省': [112.5, 37.9],
  '内蒙古自治区': [111.7, 40.8],
  '辽宁省': [123.4, 41.8],
  '吉林省': [125.3, 43.9],
  '黑龙江省': [126.6, 45.7],
  '上海市': [121.5, 31.2],
  '江苏省': [118.8, 32.1],
  '浙江省': [120.2, 30.3],
  '安徽省': [117.3, 31.8],
  '福建省': [119.3, 26.1],
  '江西省': [115.9, 28.7],
  '山东省': [117.0, 36.7],
  '河南省': [113.7, 34.8],
  '湖北省': [114.3, 30.6],
  '湖南省': [112.9, 28.2],
  '广东省': [113.3, 23.1],
  '广西壮族自治区': [108.3, 22.8],
  '海南省': [110.3, 20.0],
  '重庆市': [106.5, 29.5],
  '四川省': [104.1, 30.7],
  '贵州省': [106.6, 26.6],
  '云南省': [102.7, 25.0],
  '西藏自治区': [91.1, 29.7],
  '陕西省': [108.9, 34.3],
  '甘肃省': [103.8, 36.1],
  '青海省': [101.8, 36.6],
  '宁夏回族自治区': [106.3, 38.5],
  '新疆维吾尔自治区': [87.6, 43.8],
};

function getOverExtractionColor(rate: number): string {
  if (rate < 10) return '#10B981';
  if (rate < 20) return '#84CC16';
  if (rate < 30) return '#FBBF24';
  if (rate < 40) return '#F97316';
  return '#EF4444';
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const mapRef = useRef<HTMLDivElement>(null);
  const trendRef = useRef<HTMLDivElement>(null);
  const mapChartRef = useRef<echarts.ECharts | null>(null);
  const trendChartRef = useRef<echarts.ECharts | null>(null);
  const [selectedProvince, setSelectedProvince] = useState<ProvinceStat | null>(null);
  const [provinceStats, setProvinceStats] = useState<ProvinceStat[]>([]);
  const [monitoringWells, setMonitoringWells] = useState<MonitoringWell[]>([]);
  const [waterLevelRecords, setWaterLevelRecords] = useState<WaterLevelRecord[]>([]);
  const [subsidenceRecords, setSubsidenceRecords] = useState<SubsidenceRecord[]>([]);
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [loading, setLoading] = useState(true);

  const regionParams = user && user.role !== 'national' ? { regionCode: user.regionCode } : {};

  useEffect(() => {
    const loadAllData = async () => {
      setProvinceStats([]);
      setMonitoringWells([]);
      setWaterLevelRecords([]);
      setSubsidenceRecords([]);
      setWarnings([]);
      setSelectedProvince(null);

      setLoading(true);
      try {
        const statsParams = user && user.role !== 'national' ? { regionCode: user.regionCode } : {};

        const [wellsRes, warningsRes, reportsRes, approvalsRes, plansRes, statsRes, subsidenceRes] = await Promise.all([
          wellsApi.getWells(regionParams),
          warningsApi.getWarnings(regionParams),
          reportsApi.getReports(regionParams),
          approvalsApi.getApprovals(regionParams),
          plansApi.getPlans(regionParams),
          statsApi.getOverview(statsParams),
          subsidenceApi.getRecords(),
        ]);

        if (wellsRes.success && wellsRes.data) {
          setMonitoringWells(wellsRes.data);
        }
        if (warningsRes.success && warningsRes.data) {
          setWarnings(warningsRes.data);
        }
        if (statsRes.success && statsRes.data) {
          const stats = statsRes.data;
          if (stats.provinceStats) {
            const mappedProvinceStats: ProvinceStat[] = stats.provinceStats.map((p: any) => ({
              province: p.name || p.province,
              overminingRate: p.overminingRate || 0,
              overExtractionRate: p.overminingRate || 0,
              subsidenceRate: p.avgSubsidenceRate || 0,
              wellCount: p.wellCount || 0,
              warningCount: p.warningCount || 0,
            }));
            setProvinceStats(mappedProvinceStats);
          }
        }
        if (subsidenceRes.success && subsidenceRes.data) {
          const regionCode = user?.regionCode;
          const filteredRecords = regionCode && user?.role !== 'national'
            ? subsidenceRes.data.filter(r => r.pointId.startsWith(regionCode.slice(0, 4)))
            : subsidenceRes.data;
          setSubsidenceRecords(filteredRecords);
        }

        if (wellsRes.success && wellsRes.data && wellsRes.data.length > 0) {
          const waterLevelPromises = wellsRes.data.slice(0, 20).map((well: MonitoringWell) =>
            wellsApi.getWaterLevels(well.id, { days: 90 })
          );
          const waterLevelResults = await Promise.all(waterLevelPromises);
          const allWaterLevels: WaterLevelRecord[] = [];
          waterLevelResults.forEach(res => {
            if (res.success && res.data) {
              allWaterLevels.push(...res.data);
            }
          });
          setWaterLevelRecords(allWaterLevels);
        }
      } catch (error) {
        console.error('加载Dashboard数据失败:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAllData();
  }, [user?.id, user?.role, user?.regionCode]);

  const totalWells = useMemo(() => {
    if (monitoringWells.length > 0) {
      return monitoringWells.length;
    }
    return provinceStats.reduce((sum, p) => sum + p.wellCount, 0);
  }, [provinceStats, monitoringWells]);

  const getScopeTitle = () => {
    if (!user || user.role === 'national') return '全国';
    return user.regionName;
  };

  const overExtractionCount = useMemo(
    () => provinceStats.filter((p) => p.overExtractionRate > 20).length,
    [provinceStats]
  );

  const activeWarnings = useMemo(
    () => warnings.filter((w) => w.status !== 'resolved').length,
    [warnings]
  );

  const totalSubsidence = useMemo(() => {
    if (subsidenceRecords.length > 0) {
      const sum = subsidenceRecords.reduce((s, r) => s + r.cumulativeSubsidence, 0);
      return Math.round(sum);
    }
    if (provinceStats.length > 0) {
      const sum = provinceStats.reduce((s, p) => s + (p.subsidenceRate || 0) * (p.wellCount || 1), 0);
      return Math.round(sum * 3);
    }
    if (monitoringWells.length > 0) {
      const avgSubsidenceRate = 15;
      return Math.round(monitoringWells.length * avgSubsidenceRate * 3);
    }
    return 0;
  }, [subsidenceRecords, provinceStats, monitoringWells]);

  const subsidenceRank = useMemo(
    () => [...provinceStats].sort((a, b) => b.subsidenceRate - a.subsidenceRate).slice(0, 10),
    [provinceStats]
  );

  const overExtractionRank = useMemo(
    () => [...provinceStats].sort((a, b) => b.overExtractionRate - a.overExtractionRate).slice(0, 10),
    [provinceStats]
  );

  useEffect(() => {
    if (!mapRef.current) return;
    if (provinceStats.length === 0 && monitoringWells.length === 0) return;

    if (mapChartRef.current) {
      mapChartRef.current.dispose();
    }

    const chart = echarts.init(mapRef.current, 'dark');
    mapChartRef.current = chart;

    const isNational = !user || user.role === 'national';

    let mapData: Array<{
      name: string;
      value: [number, number, number];
      subsidenceRate: number;
      wellCount: number;
      warningCount: number;
      province: ProvinceStat;
    }> = [];

    if (isNational) {
      mapData = provinceStats.map((p) => ({
        name: p.province,
        value: [...(provinceCoords[p.province] || [100, 35]), p.overExtractionRate],
        subsidenceRate: p.subsidenceRate,
        wellCount: p.wellCount,
        warningCount: p.warningCount,
        province: p,
      }));
    } else {
      const regionGroup = new Map<string, {
        name: string;
        lons: number[];
        lats: number[];
        stat: ProvinceStat | undefined;
      }>();

      monitoringWells.forEach((well) => {
        let groupName: string;
        if (user?.role === 'provincial') {
          groupName = well.city;
        } else {
          groupName = well.district || well.city;
        }

        if (!regionGroup.has(groupName)) {
          regionGroup.set(groupName, {
            name: groupName,
            lons: [],
            lats: [],
            stat: provinceStats.find((p) => p.province === groupName),
          });
        }
        const group = regionGroup.get(groupName)!;
        group.lons.push(well.longitude);
        group.lats.push(well.latitude);
      });

      provinceStats.forEach((p) => {
        if (!regionGroup.has(p.province)) {
          regionGroup.set(p.province, {
            name: p.province,
            lons: [114 + Math.random() * 2],
            lats: [36 + Math.random() * 2],
            stat: p,
          });
        } else {
          regionGroup.get(p.province)!.stat = p;
        }
      });

      mapData = Array.from(regionGroup.values()).map((group) => {
        const avgLon = group.lons.reduce((a, b) => a + b, 0) / group.lons.length;
        const avgLat = group.lats.reduce((a, b) => a + b, 0) / group.lats.length;
        const stat = group.stat || {
          province: group.name,
          overminingRate: 15 + Math.floor(Math.random() * 25),
          overExtractionRate: 15 + Math.floor(Math.random() * 25),
          subsidenceRate: 8 + Math.floor(Math.random() * 20),
          wellCount: group.lons.length,
          warningCount: Math.floor(Math.random() * 4),
        };
        return {
          name: group.name,
          value: [avgLon, avgLat, stat.overExtractionRate || stat.overminingRate],
          subsidenceRate: stat.subsidenceRate,
          wellCount: stat.wellCount || group.lons.length,
          warningCount: stat.warningCount,
          province: stat,
        };
      });
    }

    let xMin = 75, xMax = 135, yMin = 15, yMax = 55;
    if (!isNational && mapData.length > 0) {
      const lons = mapData.map((d) => d.value[0]);
      const lats = mapData.map((d) => d.value[1]);
      const lonPad = Math.max(2, (Math.max(...lons) - Math.min(...lons)) * 0.3);
      const latPad = Math.max(1, (Math.max(...lats) - Math.min(...lats)) * 0.3);
      xMin = Math.floor(Math.min(...lons) - lonPad);
      xMax = Math.ceil(Math.max(...lons) + lonPad);
      yMin = Math.floor(Math.min(...lats) - latPad);
      yMax = Math.ceil(Math.max(...lats) + latPad);
    }

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
        formatter: (params: { data?: { name: string; value: number[]; subsidenceRate: number; wellCount: number; warningCount: number } }) => {
          if (!params.data || !params.data.name) return '';
          const d = params.data;
          return `
            <div style="font-weight:600;font-size:14px;margin-bottom:8px;color:#1A86FF">${d.name}</div>
            <div style="display:flex;justify-content:space-between;gap:20px;margin-bottom:4px">
              <span>超采率</span>
              <span style="font-weight:600;color:${getOverExtractionColor(d.value[2])}">${d.value[2]}%</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:20px;margin-bottom:4px">
              <span>沉降速率</span>
              <span style="font-weight:600">${d.subsidenceRate} mm/年</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:20px;margin-bottom:4px">
              <span>监测井数</span>
              <span style="font-weight:600">${d.wellCount} 眼</span>
            </div>
            <div style="display:flex;justify-content:space-between;gap:20px">
              <span>预警数</span>
              <span style="font-weight:600;color:${d.warningCount > 5 ? '#EF4444' : '#FBBF24'}">${d.warningCount} 条</span>
            </div>
            <div style="margin-top:6px;padding-top:6px;border-top:1px solid #334155;font-size:11px;color:#64748B">
              点击查看详情
            </div>
          `;
        },
      },
      grid: { left: 60, right: 40, top: 30, bottom: 60 },
      xAxis: {
        type: 'value',
        name: '经度',
        min: xMin,
        max: xMax,
        nameTextStyle: { color: '#64748B' },
        axisLabel: { color: '#64748B', formatter: '{value}°E' },
        splitLine: { lineStyle: { color: '#1E293B', type: 'dashed' } },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        name: '纬度',
        min: yMin,
        max: yMax,
        nameTextStyle: { color: '#64748B' },
        axisLabel: { color: '#64748B', formatter: '{value}°N' },
        splitLine: { lineStyle: { color: '#1E293B', type: 'dashed' } },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      visualMap: {
        left: 20,
        bottom: 10,
        min: 0,
        max: 60,
        text: ['高', '低'],
        textStyle: { color: '#94A3B8' },
        calculable: true,
        inRange: {
          color: ['#0E4429', '#10B981', '#84CC16', '#FBBF24', '#F97316', '#EF4444'],
        },
        formatter: (value: number) => `${value}%`,
      },
      series: [
        {
          name: '区域分布',
          type: 'effectScatter',
          coordinateSystem: 'cartesian2d',
          data: mapData,
          symbolSize: (val: number[]) => Math.max(10, Math.min(30, val[2] * 0.5 + 10)),
          showEffectOn: 'render',
          rippleEffect: { brushType: 'stroke', scale: 3, period: 4 },
          label: {
            show: true,
            position: 'right',
            formatter: (params: { name: string }) => params.name,
            color: '#E2E8F0',
            fontSize: 10,
            textBorderColor: '#0F172A',
            textBorderWidth: 2,
          },
          itemStyle: {
            color: (params: { data?: { value: number[] } }) => {
              if (!params.data) return '#1A86FF';
              return getOverExtractionColor(params.data.value[2]);
            },
            shadowBlur: 15,
            shadowColor: 'rgba(0, 102, 204, 0.6)',
          },
          zlevel: 2,
        },
      ],
    });

    chart.on('click', (params: unknown) => {
      const p = params as { data?: { province: ProvinceStat } };
      if (p.data?.province) {
        setSelectedProvince(p.data.province);
      }
    });

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
      mapChartRef.current = null;
    };
  }, [provinceStats, monitoringWells, user?.role, user?.regionCode]);

  useEffect(() => {
    if (!trendRef.current) return;

    if (trendChartRef.current) {
      trendChartRef.current.dispose();
    }

    const chart = echarts.init(trendRef.current, 'dark');
    trendChartRef.current = chart;

    if (waterLevelRecords.length === 0) {
      chart.setOption({
        backgroundColor: 'transparent',
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'center',
          textStyle: {
            color: '#64748B',
            fontSize: 14,
            fontWeight: 'normal'
          }
        },
        xAxis: { show: false },
        yAxis: { show: false },
        series: []
      });
    } else {
      const dates = [...new Set(waterLevelRecords.map((r) => r.timestamp.slice(0, 10)))].sort().slice(-90);

      const avgLevels = dates.map((date) => {
        const dayRecords = waterLevelRecords.filter((r) => r.timestamp.slice(0, 10) === date);
        if (dayRecords.length === 0) return null;
        return Number((dayRecords.reduce((sum, r) => sum + r.waterLevel, 0) / dayRecords.length).toFixed(2));
      });

      const maxLevels = dates.map((date) => {
        const dayRecords = waterLevelRecords.filter((r) => r.timestamp.slice(0, 10) === date);
        return dayRecords.length > 0 ? Math.max(...dayRecords.map((r) => r.waterLevel)) : null;
      });

      const minLevels = dates.map((date) => {
        const dayRecords = waterLevelRecords.filter((r) => r.timestamp.slice(0, 10) === date);
        return dayRecords.length > 0 ? Math.min(...dayRecords.map((r) => r.waterLevel)) : null;
      });

      chart.setOption({
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          borderColor: '#334155',
          textStyle: { color: '#E2E8F0' },
        },
        legend: {
          data: ['平均水位', '最高水位', '最低水位'],
          textStyle: { color: '#94A3B8' },
          top: 0,
        },
        grid: { left: 60, right: 30, top: 40, bottom: 50 },
        xAxis: {
          type: 'category',
          data: dates,
          boundaryGap: false,
          axisLabel: {
            color: '#64748B',
            formatter: (value: string) => value.slice(5),
            interval: 6,
          },
          axisLine: { lineStyle: { color: '#334155' } },
        },
        yAxis: {
          type: 'value',
          name: '水位 (m)',
          nameTextStyle: { color: '#64748B' },
          axisLabel: { color: '#64748B' },
          splitLine: { lineStyle: { color: '#1E293B' } },
        },
        series: [
          {
            name: '平均水位',
            type: 'line',
            data: avgLevels,
            smooth: true,
            lineStyle: { color: '#1A86FF', width: 3 },
            itemStyle: { color: '#1A86FF' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(26, 134, 255, 0.35)' },
                { offset: 1, color: 'rgba(26, 134, 255, 0.02)' },
              ]),
            },
          },
          {
            name: '最高水位',
            type: 'line',
            data: maxLevels,
            smooth: true,
            lineStyle: { color: '#43A047', width: 2, type: 'dashed' },
            itemStyle: { color: '#43A047' },
            symbol: 'none',
          },
          {
            name: '最低水位',
            type: 'line',
            data: minLevels,
            smooth: true,
            lineStyle: { color: '#E53935', width: 2, type: 'dashed' },
            itemStyle: { color: '#E53935' },
            symbol: 'none',
          },
        ],
      });
    }

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
      trendChartRef.current = null;
    };
  }, [waterLevelRecords]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title={`监测井总数（${getScopeTitle()}）`}
          value={totalWells.toLocaleString()}
          suffix="眼"
          icon={MapPin}
          colorVariant="primary"
          trend={12}
          trendType="up"
        />
        <StatCard
          title={`超采区数量（${getScopeTitle()}）`}
          value={overExtractionCount}
          suffix="个"
          icon={TrendingDown}
          colorVariant="warning"
          trend={0}
          trendType="stable"
        />
        <StatCard
          title={`活跃预警数量（${getScopeTitle()}）`}
          value={activeWarnings}
          suffix="条"
          icon={AlertTriangle}
          colorVariant="danger"
        />
        <StatCard
          title={`累计沉降量（${getScopeTitle()}）`}
          value={totalSubsidence.toLocaleString()}
          suffix="mm"
          icon={Activity}
          colorVariant="primary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-10 gap-5">
        <div className="lg:col-span-6 card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary-400" />
              {getScopeTitle()}超采热力图
            </h3>
            <span className="text-xs text-dark-400">鼠标悬停查看详情 · 点击区域下钻</span>
          </div>
          <div ref={mapRef} style={{ height: 500 }} />
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-danger-400" />
                沉降风险排名 Top 10
              </h3>
            </div>
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {subsidenceRank.map((p, idx) => (
                <div
                  key={p.province}
                  onClick={() => setSelectedProvince(p)}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-dark-700/50 cursor-pointer transition-colors group"
                >
                  <span
                    className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${
                      idx < 3 ? 'bg-danger-500/20 text-danger-400' : 'bg-dark-700 text-dark-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-white truncate">{p.province}</span>
                      <span className="text-sm font-semibold text-white">
                        {p.subsidenceRate}
                        <span className="text-xs font-normal text-dark-400 ml-0.5">mm/年</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-dark-700 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-warning-500 to-danger-500"
                          style={{ width: `${Math.min(100, (p.subsidenceRate / 50) * 100)}%` }}
                        />
                      </div>
                      <span className="text-xs text-warning-500 whitespace-nowrap">超采 {p.overExtractionRate}%</span>
                      {p.warningCount > 3 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-danger-500/20 text-danger-400">
                          {p.warningCount}预警
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-dark-500 group-hover:text-primary-400 transition-colors" />
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-warning-500" />
                超采率排名 Top 10
              </h3>
            </div>
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {overExtractionRank.map((p, idx) => (
                <div
                  key={p.province}
                  onClick={() => setSelectedProvince(p)}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-dark-700/50 cursor-pointer transition-colors group"
                >
                  <span
                    className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${
                      idx < 3 ? 'bg-warning-500/20 text-warning-500' : 'bg-dark-700 text-dark-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-white truncate">{p.province}</span>
                      <span className="text-sm font-semibold text-white">
                        {p.overExtractionRate}
                        <span className="text-xs font-normal text-dark-400 ml-0.5">%</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-dark-700 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, p.overExtractionRate * 1.5)}%`,
                            background: getOverExtractionColor(p.overExtractionRate),
                          }}
                        />
                      </div>
                      <span className="text-xs text-dark-400 whitespace-nowrap">沉降 {p.subsidenceRate}mm</span>
                      {p.grade === 'severe' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-danger-500/20 text-danger-400">
                          严重
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-dark-500 group-hover:text-primary-400 transition-colors" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary-400" />
            {getScopeTitle()}水位趋势（最近90天）
          </h3>
          <div className="flex items-center gap-4 text-xs text-dark-400">
            <span>数据来源: {monitoringWells.length} 个监测井</span>
          </div>
        </div>
        <div ref={trendRef} style={{ height: 280 }} />
      </div>

      {selectedProvince && (
        <RegionDetailModal
          province={selectedProvince}
          wells={monitoringWells}
          waterLevelRecords={waterLevelRecords}
          subsidenceRecords={subsidenceRecords}
          onClose={() => setSelectedProvince(null)}
        />
      )}
    </div>
  );
}
