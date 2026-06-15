import { useEffect, useMemo, useRef } from 'react';
import { X, Activity, MapPin, TrendingDown, AlertTriangle, Droplets } from 'lucide-react';
import * as echarts from 'echarts';
import type { ProvinceStat, MonitoringWell, WaterLevelRecord, SubsidenceRecord } from '@shared/types';

interface RegionDetailModalProps {
  province: ProvinceStat;
  wells: MonitoringWell[];
  waterLevelRecords: WaterLevelRecord[];
  subsidenceRecords: SubsidenceRecord[];
  onClose: () => void;
}

export default function RegionDetailModal({
  province,
  wells,
  waterLevelRecords,
  subsidenceRecords,
  onClose,
}: RegionDetailModalProps) {
  const waterLevelRef = useRef<HTMLDivElement>(null);
  const funnelRef = useRef<HTMLDivElement>(null);
  const wellsRef = useRef<HTMLDivElement>(null);

  const provinceWells = useMemo(
    () => wells.filter((w) => w.province === province.province),
    [wells, province.province]
  );

  const provinceWaterRecords = useMemo(() => {
    const wellIds = provinceWells.map((w) => w.id);
    return waterLevelRecords.filter((r) => wellIds.includes(r.wellId));
  }, [waterLevelRecords, provinceWells]);

  const provinceSubsidence = useMemo(
    () => subsidenceRecords,
    [subsidenceRecords]
  );

  useEffect(() => {
    if (!waterLevelRef.current) return;

    const chart = echarts.init(waterLevelRef.current, 'dark');

    const dates = [...new Set(provinceWaterRecords.map((r) => {
      const ts = r.timestamp || (r as any).date;
      return ts ? ts.slice(0, 10) : '';
    }))].filter(Boolean).sort().slice(-90);

    const avgLevels = dates.map((date) => {
      const dayRecords = provinceWaterRecords.filter((r) => {
        const ts = r.timestamp || (r as any).date;
        return ts && ts.slice(0, 10) === date;
      });
      if (dayRecords.length === 0) return null;
      return Number((dayRecords.reduce((sum, r) => sum + r.waterLevel, 0) / dayRecords.length).toFixed(2));
    });

    const maxLevels = dates.map((date) => {
      const dayRecords = provinceWaterRecords.filter((r) => {
        const ts = r.timestamp || (r as any).date;
        return ts && ts.slice(0, 10) === date;
      });
      if (dayRecords.length === 0) return null;
      return Math.max(...dayRecords.map((r) => r.waterLevel));
    });

    const minLevels = dates.map((date) => {
      const dayRecords = provinceWaterRecords.filter((r) => {
        const ts = r.timestamp || (r as any).date;
        return ts && ts.slice(0, 10) === date;
      });
      if (dayRecords.length === 0) return null;
      return Math.min(...dayRecords.map((r) => r.waterLevel));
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
      grid: { left: 50, right: 20, top: 40, bottom: 40 },
      xAxis: {
        type: 'category',
        data: dates,
        axisLabel: {
          color: '#64748B',
          formatter: (value: string) => value.slice(5),
          interval: 14,
        },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        name: '水位(m)',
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
          lineStyle: { color: '#1A86FF', width: 2 },
          itemStyle: { color: '#1A86FF' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(26, 134, 255, 0.3)' },
              { offset: 1, color: 'rgba(26, 134, 255, 0.02)' },
            ]),
          },
        },
        {
          name: '最高水位',
          type: 'line',
          data: maxLevels,
          smooth: true,
          lineStyle: { color: '#43A047', width: 1.5, type: 'dashed' },
          itemStyle: { color: '#43A047' },
          symbol: 'none',
        },
        {
          name: '最低水位',
          type: 'line',
          data: minLevels,
          smooth: true,
          lineStyle: { color: '#E53935', width: 1.5, type: 'dashed' },
          itemStyle: { color: '#E53935' },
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
  }, [provinceWaterRecords]);

  useEffect(() => {
    if (!funnelRef.current) return;

    const chart = echarts.init(funnelRef.current, 'dark');

    const gridSize = 30;
    const data: [number, number, number][] = [];
    for (let i = 0; i <= gridSize; i++) {
      for (let j = 0; j <= gridSize; j++) {
        const x = i / gridSize;
        const y = j / gridSize;
        const cx = 0.5;
        const cy = 0.5;
        const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
        const value = Math.max(0, 100 * Math.exp(-dist * 5)) + Math.random() * 5;
        data.push([i, j, Number(value.toFixed(1))]);
      }
    }

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
        formatter: (params: { value: number[] }) => {
          return `沉降量: ${params.value[2]} mm`;
        },
      },
      grid: { left: 10, right: 10, top: 10, bottom: 10 },
      xAxis: {
        type: 'category',
        data: Array.from({ length: gridSize + 1 }, (_, i) => i),
        show: false,
      },
      yAxis: {
        type: 'category',
        data: Array.from({ length: gridSize + 1 }, (_, i) => i),
        show: false,
      },
      visualMap: {
        min: 0,
        max: 100,
        calculable: true,
        orient: 'vertical',
        right: 0,
        top: 'center',
        textStyle: { color: '#64748B' },
        inRange: {
          color: ['#0E4429', '#1A936F', '#FFD166', '#FF8C00', '#E53935'],
        },
      },
      series: [
        {
          name: '沉降漏斗',
          type: 'heatmap',
          data: data,
          itemStyle: { borderWidth: 0 },
          emphasis: {
            itemStyle: { borderColor: '#fff', borderWidth: 1 },
          },
        },
        {
          name: '等高线',
          type: 'contour',
          data: data,
          lineStyle: { color: 'rgba(255,255,255,0.3)', width: 1 },
          label: { show: false },
        },
      ],
    });

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [provinceSubsidence]);

  useEffect(() => {
    if (!wellsRef.current) return;

    const chart = echarts.init(wellsRef.current, 'dark');

    const scatterData = provinceWells.map((w) => [
      w.longitude,
      w.latitude,
      w.depth,
      w.name,
      w.status,
    ]);

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#E2E8F0' },
        formatter: (params: { value: unknown[] }) => {
          const [, , depth, name, statusRaw] = params.value as [number, number, number, string, string];
          let status = statusRaw;
          if (status === 'active') status = '正常';
          else if (status === 'maintenance') status = '维护中';
          else if (status === 'inactive') status = '停用';
          return `
            <div style="font-weight:600;margin-bottom:4px">${name}</div>
            <div>井深: ${depth}m</div>
            <div>状态: ${status}</div>
          `;
        },
      },
      grid: { left: 10, right: 10, top: 10, bottom: 10 },
      xAxis: {
        type: 'value',
        name: '经度',
        nameTextStyle: { color: '#64748B' },
        axisLabel: { color: '#64748B' },
        splitLine: { lineStyle: { color: '#1E293B' } },
      },
      yAxis: {
        type: 'value',
        name: '纬度',
        nameTextStyle: { color: '#64748B' },
        axisLabel: { color: '#64748B' },
        splitLine: { lineStyle: { color: '#1E293B' } },
      },
      series: [
        {
          type: 'scatter',
          data: scatterData,
          symbolSize: (data: number[]) => Math.max(8, Math.min(25, data[2] / 20)),
          itemStyle: {
            color: (params: { value: unknown[] }) => {
              const status = (params.value as [number, number, number, string, string])[4];
              if (status === 'active' || status === '正常') return '#1A86FF';
              if (status === 'maintenance' || status === '维护中') return '#FF8C00';
              return '#64748B';
            },
            opacity: 0.85,
            shadowBlur: 10,
            shadowColor: 'rgba(26, 134, 255, 0.5)',
          },
        },
      ],
    });

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [provinceWells]);

  const stats = [
    {
      label: '监测井数量',
      value: province.wellCount,
      unit: '眼',
      icon: MapPin,
      color: 'text-primary-400',
      bg: 'bg-primary-500/10',
    },
    {
      label: '超采率',
      value: province.overExtractionRate,
      unit: '%',
      icon: TrendingDown,
      color: province.overExtractionRate > 30 ? 'text-danger-400' : 'text-warning-500',
      bg: province.overExtractionRate > 30 ? 'bg-danger-500/10' : 'bg-warning-500/10',
    },
    {
      label: '沉降速率',
      value: province.subsidenceRate,
      unit: 'mm/年',
      icon: Activity,
      color: province.subsidenceRate > 25 ? 'text-danger-400' : 'text-warning-500',
      bg: province.subsidenceRate > 25 ? 'bg-danger-500/10' : 'bg-warning-500/10',
    },
    {
      label: '活跃预警',
      value: province.warningCount,
      unit: '条',
      icon: AlertTriangle,
      color: province.warningCount > 5 ? 'text-danger-400' : 'text-warning-500',
      bg: province.warningCount > 5 ? 'bg-danger-500/10' : 'bg-warning-500/10',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-900/80 backdrop-blur-sm">
      <div className="bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-600 bg-gradient-to-r from-primary-900/30 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center">
              <Droplets className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{province.province} - 区域详情</h2>
              <p className="text-sm text-dark-400">地下水超采与地面沉降详细分析</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="grid grid-cols-4 gap-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="bg-dark-700/50 border border-dark-600 rounded-xl p-4"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                      <Icon className={`w-4 h-4 ${stat.color}`} />
                    </div>
                    <span className="text-sm text-dark-400">{stat.label}</span>
                  </div>
                  <p className="text-2xl font-bold text-white">
                    {stat.value}
                    <span className="text-sm font-normal text-dark-400 ml-1">{stat.unit}</span>
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="bg-dark-700/50 border border-dark-600 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary-400" />
                监测点近90天水位趋势
              </h3>
              <div ref={waterLevelRef} style={{ height: 260 }} />
            </div>

            <div className="bg-dark-700/50 border border-dark-600 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-warning-500" />
                沉降漏斗动态演变
              </h3>
              <div ref={funnelRef} style={{ height: 260 }} />
            </div>
          </div>

          <div className="bg-dark-700/50 border border-dark-600 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary-400" />
              开采井分布（散点图）
              <span className="ml-auto text-xs text-dark-400 font-normal">
                共 {provinceWells.length} 眼监测井 · 圆点大小代表井深
              </span>
            </h3>
            <div ref={wellsRef} style={{ height: 300 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
