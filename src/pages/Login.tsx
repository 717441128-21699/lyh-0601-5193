import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Shield, Building2, MapPin, Radio, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

type Role = 'national' | 'provincial' | 'municipal' | 'station';

const roleOptions: { value: Role; label: string; icon: typeof User }[] = [
  { value: 'national', label: '国家级', icon: Shield },
  { value: 'provincial', label: '省级', icon: Building2 },
  { value: 'municipal', label: '市级', icon: MapPin },
  { value: 'station', label: '监测站', icon: Radio },
];

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('123456');
  const [role, setRole] = useState<Role>('national');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const success = await login(username, password);

    if (success) {
      navigate('/dashboard');
    } else {
      setError('用户名或密码不正确');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-dark-900 flex items-center justify-center">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-dark-900 via-primary-900 to-dark-900 opacity-90" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `
              linear-gradient(rgba(0, 102, 204, 0.3) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0, 102, 204, 0.3) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500 rounded-full blur-[120px] opacity-20 animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-primary-400 rounded-full blur-[100px] opacity-15 animate-pulse-slow" />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="bg-dark-800/80 backdrop-blur-xl border border-primary-500/30 rounded-2xl shadow-glow-primary p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 mb-4 shadow-glow-primary">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-xl font-bold text-white mb-1">全国地下水超采与地面沉降</h1>
            <h2 className="text-xl font-bold text-primary-400">智能监测分析平台</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">角色选择</label>
              <div className="grid grid-cols-4 gap-2">
                {roleOptions.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRole(opt.value)}
                      className={`flex flex-col items-center justify-center py-3 px-2 rounded-lg border transition-all ${
                        role === opt.value
                          ? 'border-primary-400 bg-primary-500/20 text-primary-400'
                          : 'border-dark-600 bg-dark-700/50 text-dark-400 hover:border-dark-500 hover:text-dark-300'
                      }`}
                    >
                      <Icon className="w-5 h-5 mb-1" />
                      <span className="text-xs">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">用户名</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入用户名"
                  className="w-full pl-10 pr-4 py-3 bg-dark-700/50 border border-dark-600 rounded-lg text-white placeholder-dark-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-300 mb-2">密码</label>
              <div className="relative">
                <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className="w-full pl-10 pr-12 py-3 bg-dark-700/50 border border-dark-600 rounded-lg text-white placeholder-dark-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-300"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-danger-500 text-sm bg-danger-500/10 border border-danger-500/30 rounded-lg px-4 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-400 hover:to-primary-500 text-white font-semibold rounded-lg transition-all shadow-glow-primary disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? '登录中...' : '登 录'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-dark-600">
            <p className="text-xs text-dark-400 text-center mb-2">测试账号（密码均为 123456）</p>
            <div className="grid grid-cols-2 gap-2 text-xs text-dark-400">
              <div className="bg-dark-700/30 rounded px-2 py-1 text-center">admin (国家级)</div>
              <div className="bg-dark-700/30 rounded px-2 py-1 text-center">hebei_admin (省级)</div>
              <div className="bg-dark-700/30 rounded px-2 py-1 text-center">shijiazhuang_admin (市级)</div>
              <div className="bg-dark-700/30 rounded px-2 py-1 text-center">station_01 (监测站)</div>
            </div>
          </div>
        </div>

        <p className="text-center text-dark-500 text-xs mt-6">
          © 2026 全国地下水超采与地面沉降智能监测分析平台
        </p>
      </div>
    </div>
  );
}
