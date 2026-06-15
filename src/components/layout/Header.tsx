import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  ChevronDown,
  User,
  LogOut,
  MapPin,
  Layers,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

const provinces = [
  { code: '110000', name: '北京市' },
  { code: '120000', name: '天津市' },
  { code: '130000', name: '河北省' },
  { code: '140000', name: '山西省' },
  { code: '150000', name: '内蒙古自治区' },
  { code: '320000', name: '江苏省' },
  { code: '370000', name: '山东省' },
  { code: '410000', name: '河南省' },
];

const aquifers = [
  { code: 'q4', name: '第四系含水层' },
  { code: 'n', name: '新近系含水层' },
  { code: 'o', name: '奥陶系含水层' },
  { code: 'c', name: '寒武系含水层' },
];

export default function Header() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [selectedProvince, setSelectedProvince] = useState(provinces[0]);
  const [selectedAquifer, setSelectedAquifer] = useState(aquifers[0]);
  const [provinceDropdownOpen, setProvinceDropdownOpen] = useState(false);
  const [aquiferDropdownOpen, setAquiferDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [unreadCount] = useState(5);

  const provinceRef = useRef<HTMLDivElement>(null);
  const aquiferRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (provinceRef.current && !provinceRef.current.contains(e.target as Node)) {
        setProvinceDropdownOpen(false);
      }
      if (aquiferRef.current && !aquiferRef.current.contains(e.target as Node)) {
        setAquiferDropdownOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-dark-900/80 backdrop-blur-sm border-b border-dark-600">
      <div className="flex items-center gap-4">
        <div ref={provinceRef} className="relative">
          <button
            onClick={() => {
              setProvinceDropdownOpen(!provinceDropdownOpen);
              setAquiferDropdownOpen(false);
              setUserDropdownOpen(false);
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-dark-700/60 border border-dark-600 hover:border-primary-500/50 hover:bg-dark-700 transition-all duration-200 text-dark-100"
          >
            <MapPin className="w-4 h-4 text-primary-400" />
            <span className="text-sm font-medium">{selectedProvince.name}</span>
            <ChevronDown className={cn('w-4 h-4 transition-transform duration-200', provinceDropdownOpen && 'rotate-180')} />
          </button>
          {provinceDropdownOpen && (
            <div className="absolute top-full left-0 mt-2 w-48 bg-dark-800 border border-dark-600 rounded-lg shadow-lg z-50 py-1">
              {provinces.map((province) => (
                <button
                  key={province.code}
                  onClick={() => {
                    setSelectedProvince(province);
                    setProvinceDropdownOpen(false);
                  }}
                  className={cn(
                    'w-full text-left px-4 py-2 text-sm hover:bg-dark-700 transition-colors duration-150',
                    selectedProvince.code === province.code ? 'text-primary-400 bg-primary-600/10' : 'text-dark-200'
                  )}
                >
                  {province.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div ref={aquiferRef} className="relative">
          <button
            onClick={() => {
              setAquiferDropdownOpen(!aquiferDropdownOpen);
              setProvinceDropdownOpen(false);
              setUserDropdownOpen(false);
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-dark-700/60 border border-dark-600 hover:border-primary-500/50 hover:bg-dark-700 transition-all duration-200 text-dark-100"
          >
            <Layers className="w-4 h-4 text-primary-400" />
            <span className="text-sm font-medium">{selectedAquifer.name}</span>
            <ChevronDown className={cn('w-4 h-4 transition-transform duration-200', aquiferDropdownOpen && 'rotate-180')} />
          </button>
          {aquiferDropdownOpen && (
            <div className="absolute top-full left-0 mt-2 w-48 bg-dark-800 border border-dark-600 rounded-lg shadow-lg z-50 py-1">
              {aquifers.map((aquifer) => (
                <button
                  key={aquifer.code}
                  onClick={() => {
                    setSelectedAquifer(aquifer);
                    setAquiferDropdownOpen(false);
                  }}
                  className={cn(
                    'w-full text-left px-4 py-2 text-sm hover:bg-dark-700 transition-colors duration-150',
                    selectedAquifer.code === aquifer.code ? 'text-primary-400 bg-primary-600/10' : 'text-dark-200'
                  )}
                >
                  {aquifer.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
          <input
            type="text"
            placeholder="搜索监测井、预警..."
            className="w-64 pl-10 pr-4 py-2 rounded-lg bg-dark-700/60 border border-dark-600 text-dark-100 text-sm placeholder:text-dark-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 transition-all duration-200"
          />
        </div>

        <button className="relative w-10 h-10 rounded-lg bg-dark-700/60 border border-dark-600 hover:border-primary-500/50 hover:bg-dark-700 transition-all duration-200 flex items-center justify-center text-dark-300 hover:text-dark-100">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-danger-500 text-white text-xs font-medium flex items-center justify-center border-2 border-dark-900">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <div ref={userRef} className="relative">
          <button
            onClick={() => {
              setUserDropdownOpen(!userDropdownOpen);
              setProvinceDropdownOpen(false);
              setAquiferDropdownOpen(false);
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-dark-700/60 border border-dark-600 hover:border-primary-500/50 hover:bg-dark-700 transition-all duration-200"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col items-start">
              <span className="text-sm font-medium text-dark-100 leading-tight">{user?.name || '管理员'}</span>
              <span className="text-xs text-dark-400 leading-tight">
                {user?.role === 'national'
                  ? '国家级'
                  : user?.role === 'provincial'
                    ? '省级'
                    : user?.role === 'municipal'
                      ? '市级'
                      : user?.role === 'station'
                        ? '站点级'
                        : '系统管理员'}
              </span>
            </div>
            <ChevronDown className={cn('w-4 h-4 text-dark-400 transition-transform duration-200', userDropdownOpen && 'rotate-180')} />
          </button>
          {userDropdownOpen && (
            <div className="absolute top-full right-0 mt-2 w-48 bg-dark-800 border border-dark-600 rounded-lg shadow-lg z-50 py-1">
              <div className="px-4 py-2 border-b border-dark-600">
                <p className="text-sm font-medium text-dark-100">{user?.name || '管理员'}</p>
                <p className="text-xs text-dark-400">{user?.username || 'admin'}</p>
              </div>
              <button
                onClick={async () => {
                  setUserDropdownOpen(false);
                  await logout();
                  navigate('/login');
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger-400 hover:bg-danger-500/10 hover:text-danger-300 transition-colors duration-150"
              >
                <LogOut className="w-4 h-4" />
                <span>退出登录</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
