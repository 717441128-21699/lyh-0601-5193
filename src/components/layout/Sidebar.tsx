import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  AlertTriangle,
  FileCheck,
  FileSpreadsheet,
  FileBarChart,
  Settings,
  ChevronLeft,
  ChevronRight,
  Droplets,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MenuItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const menuItems: MenuItem[] = [
  { path: '/dashboard', label: '核心看板', icon: LayoutDashboard },
  { path: '/monitoring-data', label: '监测数据', icon: Database },
  { path: '/warning-center', label: '预警中心', icon: AlertTriangle },
  { path: '/approvals', label: '审批管理', icon: FileCheck },
  { path: '/mining-plans', label: '开采计划', icon: FileSpreadsheet },
  { path: '/reports', label: '诊断报告', icon: FileBarChart },
  { path: '/system/users', label: '系统管理', icon: Settings },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'relative h-full flex flex-col bg-dark-900 border-r border-dark-600 transition-all duration-300 ease-in-out',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="h-16 flex items-center justify-center border-b border-dark-600 px-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-glow-primary">
            <Droplets className="w-6 h-6 text-white" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-lg font-bold text-dark-100 whitespace-nowrap">地下水监测</span>
              <span className="text-xs text-dark-400 whitespace-nowrap">分析管理平台</span>
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 py-4 px-3 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
                    collapsed ? 'justify-center' : '',
                    isActive
                      ? 'bg-primary-600/20 text-primary-300 border border-primary-500/40 shadow-glow-primary'
                      : 'text-dark-300 hover:text-dark-100 hover:bg-dark-700/60 border border-transparent'
                  )
                }
                title={collapsed ? item.label : undefined}
              >
                <item.icon className={cn('w-5 h-5 flex-shrink-0')} />
                {!collapsed && <span className="text-sm font-medium whitespace-nowrap">{item.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-3 border-t border-dark-600">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-dark-300 hover:text-dark-100 hover:bg-dark-700/60 transition-all duration-200"
        >
          {collapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <>
              <ChevronLeft className="w-5 h-5" />
              <span className="text-sm">收起菜单</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
