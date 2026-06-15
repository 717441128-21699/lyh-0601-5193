import { useState, useMemo, useRef } from 'react';
import {
  Droplets,
  Plus,
  Edit2,
  Power,
  Upload,
  X,
  MapPin,
  Filter,
  Download,
  FileUp,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import DataTable, { type Column } from '@/components/ui/DataTable';
import { monitoringWells as mockWells } from '@/mock';
import { cn } from '@/lib/utils';
import type { MonitoringWell, WellStatus } from '@shared/types';

interface WellTableData extends Record<string, unknown> {
  id: string;
  code: string;
  name: string;
  province: string;
  city: string;
  district: string;
  aquifer: string;
  longitude: number;
  latitude: number;
  depth: number;
  status: WellStatus;
  location: string;
}

const statusLabels: Record<WellStatus, string> = {
  active: '正常',
  inactive: '停用',
  maintenance: '维护中',
};

const statusColors: Record<WellStatus, string> = {
  active: 'bg-success-500/15 text-success-500',
  inactive: 'bg-danger-500/15 text-danger-400',
  maintenance: 'bg-warning-500/15 text-warning-500',
};

const provinces = [
  { name: '全部', value: '' },
  { name: '河北省', value: '河北省' },
  { name: '山东省', value: '山东省' },
  { name: '河南省', value: '河南省' },
  { name: '江苏省', value: '江苏省' },
  { name: '山西省', value: '山西省' },
  { name: '陕西省', value: '陕西省' },
  { name: '北京市', value: '北京市' },
  { name: '天津市', value: '天津市' },
];

const aquiferTypes = [
  { name: '全部', value: '' },
  { name: '浅层潜水', value: '浅层潜水' },
  { name: '深层承压水', value: '深层承压水' },
  { name: '岩溶水', value: '岩溶水' },
];

const wellStatuses = [
  { name: '全部', value: '' },
  { name: '正常', value: 'active' },
  { name: '维护中', value: 'maintenance' },
  { name: '停用', value: 'inactive' },
];

interface WellFormData {
  id?: string;
  code: string;
  name: string;
  province: string;
  city: string;
  district: string;
  aquifer: string;
  longitude: string;
  latitude: string;
  depth: string;
  status: WellStatus;
}

const emptyFormData: WellFormData = {
  code: '',
  name: '',
  province: '',
  city: '',
  district: '',
  aquifer: '浅层潜水',
  longitude: '',
  latitude: '',
  depth: '',
  status: 'active',
};

const mapStatus = (status: string): WellStatus => {
  if (status === '正常' || status === 'active') return 'active';
  if (status === '停用' || status === 'inactive') return 'inactive';
  return 'maintenance';
};

export default function WellManagement() {
  const [wells, setWells] = useState<WellTableData[]>(
    mockWells.map((w) => ({
      id: w.id,
      code: w.code,
      name: w.name,
      province: w.province,
      city: w.city,
      district: w.district,
      aquifer: ((w as unknown) as Record<string, unknown>).aquifer as string || ((w as unknown) as Record<string, unknown>).aquiferType as string || '',
      longitude: w.longitude,
      latitude: w.latitude,
      depth: w.depth,
      status: mapStatus(w.status as string),
      location: `${w.province}${w.city}${w.district}`,
    }))
  );
  const [showModal, setShowModal] = useState(false);
  const [editingWell, setEditingWell] = useState<WellTableData | null>(null);
  const [formData, setFormData] = useState<WellFormData>(emptyFormData);
  const [provinceFilter, setProvinceFilter] = useState('');
  const [aquiferFilter, setAquiferFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredWells = useMemo(() => {
    return wells.filter((well) => {
      if (provinceFilter && well.province !== provinceFilter) return false;
      if (aquiferFilter && well.aquifer !== aquiferFilter) return false;
      if (statusFilter && well.status !== statusFilter) return false;
      return true;
    });
  }, [wells, provinceFilter, aquiferFilter, statusFilter]);

  const handleAddWell = () => {
    setEditingWell(null);
    setFormData(emptyFormData);
    setShowModal(true);
  };

  const handleEditWell = (well: WellTableData) => {
    setEditingWell(well);
    setFormData({
      id: well.id,
      code: well.code,
      name: well.name,
      province: well.province,
      city: well.city,
      district: well.district,
      aquifer: well.aquifer,
      longitude: String(well.longitude),
      latitude: String(well.latitude),
      depth: String(well.depth),
      status: well.status,
    });
    setShowModal(true);
  };

  const handleToggleStatus = (wellId: string) => {
    setWells((prev) =>
      prev.map((w) =>
        w.id === wellId
          ? { ...w, status: w.status === 'active' ? 'inactive' : 'active' }
          : w
      )
    );
  };

  const handleSubmit = () => {
    if (!formData.code || !formData.name) {
      return;
    }

    if (editingWell) {
      setWells((prev) =>
        prev.map((w) =>
          w.id === editingWell.id
            ? {
                ...w,
                code: formData.code,
                name: formData.name,
                province: formData.province,
                city: formData.city,
                district: formData.district,
                aquifer: formData.aquifer,
                longitude: Number(formData.longitude) || 0,
                latitude: Number(formData.latitude) || 0,
                depth: Number(formData.depth) || 0,
                status: formData.status,
                location: `${formData.province}${formData.city}${formData.district}`,
              }
            : w
        )
      );
    } else {
      const newWell: WellTableData = {
        id: `w${Date.now()}`,
        code: formData.code,
        name: formData.name,
        province: formData.province,
        city: formData.city,
        district: formData.district,
        aquifer: formData.aquifer,
        longitude: Number(formData.longitude) || 0,
        latitude: Number(formData.latitude) || 0,
        depth: Number(formData.depth) || 0,
        status: formData.status,
        location: `${formData.province}${formData.city}${formData.district}`,
      };
      setWells((prev) => [...prev, newWell]);
    }

    setShowModal(false);
  };

  const handleBatchImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

        const newWells: WellTableData[] = json.map((row, idx) => ({
          id: `w${Date.now()}${idx}`,
          code: String(row['井编号'] || row['code'] || `GW-IMPORT-${idx + 1}`),
          name: String(row['名称'] || row['name'] || `导入监测井${idx + 1}`),
          province: String(row['省份'] || row['province'] || ''),
          city: String(row['城市'] || row['city'] || ''),
          district: String(row['区县'] || row['district'] || ''),
          aquifer: String(row['含水层'] || row['aquifer'] || '浅层潜水'),
          longitude: Number(row['经度'] || row['longitude']) || 0,
          latitude: Number(row['纬度'] || row['latitude']) || 0,
          depth: Number(row['井深'] || row['depth']) || 0,
          status: (row['状态'] as WellStatus) || 'active',
          location: `${row['省份'] || ''}${row['城市'] || ''}${row['区县'] || ''}`,
        }));

        setWells((prev) => [...prev, ...newWells]);
      } catch (error) {
        console.error('导入失败:', error);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleDownloadTemplate = () => {
    const template = [
      {
        井编号: 'GW-130000-00001',
        名称: '示例监测井1号',
        省份: '河北省',
        城市: '石家庄市',
        区县: '长安区',
        含水层: '浅层潜水',
        经度: 114.5149,
        纬度: 38.0428,
        井深: 50,
        状态: 'active',
      },
    ];
    const worksheet = XLSX.utils.json_to_sheet(template);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '监测井导入模板');
    XLSX.writeFile(workbook, '监测井导入模板.xlsx');
  };

  const columns: Column<WellTableData>[] = [
    { key: 'code', header: '井编号', sortable: true, width: '160px' },
    { key: 'name', header: '名称', sortable: true, width: '180px' },
    {
      key: 'location',
      header: '位置',
      sortable: true,
      accessor: (row) => (
        <span className="inline-flex items-center gap-1.5 text-sm">
          <MapPin className="w-3.5 h-3.5 text-primary-400" />
          {row.location}
        </span>
      ),
    },
    {
      key: 'aquifer',
      header: '含水层',
      sortable: true,
      width: '120px',
      accessor: (row) => (
        <span
          className={cn(
            'px-2 py-0.5 rounded text-xs',
            row.aquifer === '浅层潜水' && 'bg-success-500/15 text-success-500',
            row.aquifer === '深层承压水' && 'bg-primary-500/15 text-primary-400',
            row.aquifer === '岩溶水' && 'bg-warning-500/15 text-warning-500'
          )}
        >
          {row.aquifer}
        </span>
      ),
    },
    {
      key: 'coordinates',
      header: '经纬度',
      sortable: false,
      width: '180px',
      accessor: (row) => (
        <span className="text-sm font-mono text-dark-300">
          {row.longitude.toFixed(4)}°E, {row.latitude.toFixed(4)}°N
        </span>
      ),
    },
    {
      key: 'depth',
      header: '井深',
      sortable: true,
      align: 'right',
      width: '100px',
      accessor: (row) => (
        <span className="font-mono text-sm">
          {row.depth}<span className="text-dark-400 text-xs ml-0.5">m</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: '状态',
      sortable: true,
      align: 'center',
      width: '100px',
      accessor: (row) => (
        <span className={cn('px-2 py-0.5 rounded text-xs font-medium', statusColors[row.status])}>
          {statusLabels[row.status]}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '操作',
      align: 'center',
      width: '140px',
      accessor: (row) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEditWell(row);
            }}
            className="p-1.5 rounded-lg text-primary-400 hover:bg-primary-500/15 transition-colors"
            title="编辑"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleStatus(row.id);
            }}
            className={cn(
              'p-1.5 rounded-lg transition-colors',
              row.status === 'active'
                ? 'text-warning-500 hover:bg-warning-500/15'
                : 'text-success-500 hover:bg-success-500/15'
            )}
            title={row.status === 'active' ? '停用' : '启用'}
          >
            <Power className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen tech-bg">
      <div className="relative z-10 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Droplets className="w-6 h-6 text-primary-400" />
              监测井管理
            </h1>
            <p className="text-sm text-dark-400 mt-1">全国地下水监测井基础信息管理</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadTemplate}
              className="flex items-center gap-2 px-4 py-2.5 bg-dark-700/50 border border-dark-600 rounded-lg text-dark-200 hover:bg-dark-700 hover:border-dark-500 transition-all"
            >
              <Download className="w-4 h-4" />
              <span className="text-sm">下载模板</span>
            </button>
            <button
              onClick={handleBatchImport}
              className="flex items-center gap-2 px-4 py-2.5 bg-dark-700/50 border border-dark-600 rounded-lg text-dark-200 hover:bg-dark-700 hover:border-dark-500 transition-all"
            >
              <Upload className="w-4 h-4" />
              <span className="text-sm">批量导入</span>
            </button>
            <button
              onClick={handleAddWell}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all shadow-glow-primary"
            >
              <Plus className="w-4 h-4" />
              <span className="text-sm font-medium">新增监测井</span>
            </button>
          </div>
        </div>

        <div className="glow-border p-4">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-primary-400" />
            <span className="text-sm font-medium text-white">筛选条件</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs text-dark-400 mb-1.5 block">省份</label>
              <select
                value={provinceFilter}
                onChange={(e) => setProvinceFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
              >
                {provinces.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-dark-400 mb-1.5 block">含水层</label>
              <select
                value={aquiferFilter}
                onChange={(e) => setAquiferFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
              >
                {aquiferTypes.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-dark-400 mb-1.5 block">状态</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
              >
                {wellStatuses.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <DataTable<WellTableData>
          data={filteredWells}
          columns={columns}
          rowKey="id"
          searchable
          searchKeys={['code', 'name', 'location']}
          searchPlaceholder="搜索井编号、名称、位置..."
          pagination
          pageSize={10}
          emptyText="暂无监测井数据"
          defaultSortKey="code"
          defaultSortOrder="asc"
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileChange}
        className="hidden"
      />

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          />
          <div className="relative w-full max-w-2xl bg-dark-800 border border-dark-600 rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-dark-600">
              <h3 className="text-lg font-semibold text-white">
                {editingWell ? '编辑监测井' : '新增监测井'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">井编号 <span className="text-danger-400">*</span></label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="如: GW-130000-00001"
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
                </div>
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">名称 <span className="text-danger-400">*</span></label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="如: 石家庄1号监测井"
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">省份</label>
                  <input
                    type="text"
                    value={formData.province}
                    onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                    placeholder="河北省"
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
                </div>
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">城市</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="石家庄市"
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
                </div>
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">区县</label>
                  <input
                    type="text"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    placeholder="长安区"
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">含水层类型</label>
                  <select
                    value={formData.aquifer}
                    onChange={(e) => setFormData({ ...formData, aquifer: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all cursor-pointer"
                  >
                    <option value="浅层潜水">浅层潜水</option>
                    <option value="深层承压水">深层承压水</option>
                    <option value="岩溶水">岩溶水</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">经度</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                    placeholder="114.5149"
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
                </div>
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">纬度</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                    placeholder="38.0428"
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">井深 (米)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.depth}
                    onChange={(e) => setFormData({ ...formData, depth: e.target.value })}
                    placeholder="50"
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
                </div>
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">状态</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as WellStatus })}
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all cursor-pointer"
                  >
                    <option value="active">正常</option>
                    <option value="maintenance">维护中</option>
                    <option value="inactive">停用</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-dark-600 bg-dark-900/30">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg border border-dark-600 text-dark-300 hover:bg-dark-700 hover:text-white transition-colors text-sm"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                className="px-4 py-2 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium transition-colors shadow-glow-primary"
              >
                {editingWell ? '保存修改' : '确认添加'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
