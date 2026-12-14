import type { ChangeEvent, FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail, ArrowRight } from 'lucide-react';
import type { LoginRequest } from '../../../../shared/api/dto/auth.dto';
import type { LoginFormErrors } from '../authValidation';

interface Props {
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
  formData: LoginRequest;
  handleChange: (event: ChangeEvent<HTMLInputElement>) => void;
  errors: LoginFormErrors;
  showPassword: boolean;
  setShowPassword: (value: boolean) => void;
  rememberMe: boolean;
  setRememberMe: (value: boolean) => void;
  isLoading: boolean;
}

export function LoginForm({
  handleSubmit,
  formData,
  handleChange,
  errors,
  showPassword,
  setShowPassword,
  rememberMe,
  setRememberMe,
  isLoading,
}: Props) {
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Email Field */}
      <div>
        <label
          htmlFor="login-email"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
        >
          Địa chỉ email <span className="text-red-400">*</span>
        </label>
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <Mail className="w-4 h-4" />
          </span>
          <input
            id="login-email"
            type="email"
            name="email"
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="name@example.com"
            className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm text-white placeholder-slate-500 transition-all focus:outline-none focus:ring-2 ${
              errors.email
                ? 'border-red-500/80 bg-red-950/20 focus:ring-red-500/30'
                : 'border-slate-800 bg-slate-800/50 hover:bg-slate-800/80 focus:border-blue-500 focus:ring-blue-500/20'
            }`}
          />
        </div>
        {errors.email && <p className="mt-1 text-xs text-red-400 font-medium">{errors.email}</p>}
      </div>
    
      {/* Password Field */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            Mật khẩu <span className="text-red-400">*</span>
          </label>
          <a
            href="#forgot"
            onClick={(e) => {
              e.preventDefault();
              alert('Tính năng khôi phục mật khẩu đang được tích hợp qua email.');
            }}
            className="text-xs text-blue-400 hover:text-blue-300 transition hover:underline"
          >
            Quên mật khẩu?
          </a>
        </div>
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <Lock className="w-4 h-4" />
          </span>
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
            className={`w-full pl-10 pr-11 py-3 rounded-xl border text-sm text-white placeholder-slate-500 transition-all focus:outline-none focus:ring-2 ${
              errors.password
                ? 'border-red-500/80 bg-red-950/20 focus:ring-red-500/30'
                : 'border-slate-800 bg-slate-800/50 hover:bg-slate-800/80 focus:border-blue-500 focus:ring-blue-500/20'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-300 transition focus:outline-none"
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {errors.password && <p className="mt-1 text-xs text-red-400 font-medium">{errors.password}</p>}
      </div>
    
      {/* Remember Me Checkbox */}
      <div className="flex items-center gap-2 pt-1">
        <input
          id="rememberMe"
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-blue-600 focus:ring-blue-500/30 focus:ring-offset-0 cursor-pointer"
        />
        <label htmlFor="rememberMe" className="text-xs text-slate-300 cursor-pointer select-none">
          Ghi nhớ đăng nhập trên thiết bị này
        </label>
      </div>
    
      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full mt-3 py-3.5 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 disabled:opacity-60 text-white font-semibold rounded-xl text-sm shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all duration-200 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <svg
              className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <span>Đang đăng nhập...</span>
          </>
        ) : (
          <>
            <span>Đăng nhập ngay</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}
