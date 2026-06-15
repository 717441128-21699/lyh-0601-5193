import { useState, useMemo } from 'react';
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  UserCheck,
  UserX,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Search,
  X,
  MapPin,
  Filter,
} from 'lucide-react';
import DataTable, { type Column } from '@/components/ui/DataTable';
import { users as mockUsers } from '@/mock';
import { cn } from '@/lib/utils';
import type { User, UserRole } from '@shared/types';

interface UserTableData extends Record<string, unknown> {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  regionName: string;
  regionCode: string;
  status: 'active' | 'disabled';
}

const roleLabels: Record<UserRole, string> = {
  national: '国家级',
  provincial: '省级',
  municipal: '市级',
  station: '监测站',
};

const roleColors: Record<UserRole, string> = {
  national: 'bg-purple-500/15 text-purple-400',
  provincial: 'bg-primary-500/15 text-primary-400',
  municipal: 'bg-warning-500/15 text-warning-500',
  station: 'bg-success-500/15 text-success-500',
};

const roleIcons = {
  national: ShieldAlert,
  provincial: ShieldCheck,
  municipal: Shield,
  station: Shield,
};

const regions = [
  { name: '全部', value: '' },
  { name: '全国', value: '全国' },
  { name: '河北省', value: '河北省' },
  { name: '山东省', value: '山东省' },
  { name: '河南省', value: '河南省' },
  { name: '邯郸市', value: '邯郸市' },
  { name: '石家庄', value: '石家庄' },
];

interface UserFormData {
  id?: string;
  username: string;
  name: string;
  password: string;
  role: UserRole;
  regionName: string;
  regionCode: string;
}

const emptyFormData: UserFormData = {
  username: '',
  name: '',
  password: '',
  role: 'station',
  regionName: '',
  regionCode: '',
};

export default function UserManagement() {
  const [users, setUsers] = useState<UserTableData[]>(
    mockUsers.map((u) => ({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      regionName: ((u as unknown) as Record<string, unknown>).regionName as string || ((u as unknown) as Record<string, unknown>).region as string || '',
      regionCode: u.regionCode,
      status: 'active' as const,
    }))
  );
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserTableData | null>(null);
  const [formData, setFormData] = useState<UserFormData>(emptyFormData);
  const [roleFilter, setRoleFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      if (roleFilter && user.role !== roleFilter) return false;
      if (regionFilter && !user.regionName.includes(regionFilter)) return false;
      if (statusFilter && user.status !== statusFilter) return false;
      return true;
    });
  }, [users, roleFilter, regionFilter, statusFilter]);

  const handleAddUser = () => {
    setEditingUser(null);
    setFormData(emptyFormData);
    setShowModal(true);
  };

  const handleEditUser = (user: UserTableData) => {
    setEditingUser(user);
    setFormData({
      id: user.id,
      username: user.username,
      name: user.name,
      password: '',
      role: user.role,
      regionName: user.regionName,
      regionCode: user.regionCode,
    });
    setShowModal(true);
  };

  const handleToggleStatus = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, status: u.status === 'active' ? 'disabled' : 'active' }
          : u
      )
    );
  };

  const handleDeleteUser = (userId: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    setShowDeleteConfirm(null);
  };

  const handleSubmit = () => {
    if (!formData.username || !formData.name || !formData.role) {
      return;
    }

    if (editingUser) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id
            ? {
                ...u,
                username: formData.username,
                name: formData.name,
                role: formData.role,
                regionName: formData.regionName,
                regionCode: formData.regionCode,
              }
            : u
        )
      );
    } else {
      const newUser: UserTableData = {
        id: `u${Date.now()}`,
        username: formData.username,
        name: formData.name,
        role: formData.role,
        regionName: formData.regionName,
        regionCode: formData.regionCode,
        status: 'active',
      };
      setUsers((prev) => [...prev, newUser]);
    }

    setShowModal(false);
  };

  const columns: Column<UserTableData>[] = [
    { key: 'username', header: '用户名', sortable: true, width: '140px' },
    { key: 'name', header: '姓名', sortable: true, width: '120px' },
    {
      key: 'role',
      header: '角色',
      sortable: true,
      width: '140px',
      accessor: (row) => {
        const RoleIcon = roleIcons[row.role];
        return (
          <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium', roleColors[row.role])}>
            <RoleIcon className="w-3.5 h-3.5" />
            {roleLabels[row.role]}
          </span>
        );
      },
    },
    {
      key: 'region',
      header: '所属区域',
      sortable: true,
      accessor: (row) => (
        <span className="inline-flex items-center gap-1.5 text-sm">
          <MapPin className="w-3.5 h-3.5 text-primary-400" />
          {row.regionName}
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
        <span
          className={cn(
            'px-2.5 py-1 rounded text-xs font-medium',
            row.status === 'active'
              ? 'bg-success-500/15 text-success-500'
              : 'bg-danger-500/15 text-danger-400'
          )}
        >
          {row.status === 'active' ? '启用' : '禁用'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '操作',
      align: 'center',
      width: '180px',
      accessor: (row) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleEditUser(row);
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
            title={row.status === 'active' ? '禁用' : '启用'}
          >
            {row.status === 'active' ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowDeleteConfirm(row.id);
            }}
            className="p-1.5 rounded-lg text-danger-400 hover:bg-danger-500/15 transition-colors"
            title="删除"
          >
            <Trash2 className="w-4 h-4" />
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
              <Users className="w-6 h-6 text-primary-400" />
              用户管理
            </h1>
            <p className="text-sm text-dark-400 mt-1">系统用户账号与权限管理</p>
          </div>
          <button
            onClick={handleAddUser}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-all shadow-glow-primary"
          >
            <Plus className="w-4 h-4" />
            <span className="text-sm font-medium">新增用户</span>
          </button>
        </div>

        <div className="glow-border p-4">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-primary-400" />
            <span className="text-sm font-medium text-white">筛选条件</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs text-dark-400 mb-1.5 block">角色</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
              >
                <option value="">全部角色</option>
                <option value="national">国家级</option>
                <option value="provincial">省级</option>
                <option value="municipal">市级</option>
                <option value="station">监测站</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-dark-400 mb-1.5 block">所属区域</label>
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-dark-800/50 border border-dark-600 text-dark-100 text-sm focus:outline-none focus:border-primary-500"
              >
                {regions.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.name}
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
                <option value="">全部状态</option>
                <option value="active">启用</option>
                <option value="disabled">禁用</option>
              </select>
            </div>
          </div>
        </div>

        <DataTable<UserTableData>
          data={filteredUsers}
          columns={columns}
          rowKey="id"
          searchable
          searchKeys={['username', 'name', 'regionName']}
          searchPlaceholder="搜索用户名、姓名、区域..."
          pagination
          pageSize={10}
          emptyText="暂无用户数据"
          defaultSortKey="username"
          defaultSortOrder="asc"
        />
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          />
          <div className="relative w-full max-w-lg bg-dark-800 border border-dark-600 rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-dark-600">
              <h3 className="text-lg font-semibold text-white">
                {editingUser ? '编辑用户' : '新增用户'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm text-dark-300 mb-1.5 block">用户名 <span className="text-danger-400">*</span></label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="请输入用户名"
                  className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                />
              </div>

              <div>
                <label className="text-sm text-dark-300 mb-1.5 block">姓名 <span className="text-danger-400">*</span></label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="请输入姓名"
                  className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                />
              </div>

              {!editingUser && (
                <div>
                  <label className="text-sm text-dark-300 mb-1.5 block">密码 <span className="text-danger-400">*</span></label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="请输入初始密码"
                    className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
                </div>
              )}

              <div>
                <label className="text-sm text-dark-300 mb-1.5 block">角色 <span className="text-danger-400">*</span></label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                  className="w-full px-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all cursor-pointer"
                >
                  <option value="national">国家级</option>
                  <option value="provincial">省级</option>
                  <option value="municipal">市级</option>
                  <option value="station">监测站</option>
                </select>
              </div>

              <div>
                <label className="text-sm text-dark-300 mb-1.5 block">所属区域</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                  <input
                    type="text"
                    value={formData.regionName}
                    onChange={(e) => setFormData({ ...formData, regionName: e.target.value })}
                    placeholder="请输入或选择所属区域"
                    className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-dark-900/60 border border-dark-600 text-white text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all placeholder:text-dark-500"
                  />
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
                {editingUser ? '保存修改' : '确认添加'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowDeleteConfirm(null)}
          />
          <div className="relative w-full max-w-sm bg-dark-800 border border-dark-600 rounded-xl shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-danger-500/15 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-6 h-6 text-danger-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">确认删除</h3>
                <p className="text-sm text-dark-400">此操作不可撤销</p>
              </div>
            </div>
            <p className="text-sm text-dark-300 mb-6">
              确定要删除该用户账号吗？删除后该账号将无法恢复。
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 rounded-lg border border-dark-600 text-dark-300 hover:bg-dark-700 hover:text-white transition-colors text-sm"
              >
                取消
              </button>
              <button
                onClick={() => handleDeleteUser(showDeleteConfirm)}
                className="px-4 py-2 rounded-lg bg-danger-500 hover:bg-danger-600 text-white text-sm font-medium transition-colors"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
