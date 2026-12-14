import type { ChangeEvent, FormEvent, Dispatch, SetStateAction } from 'react';
import { Eye, EyeOff, Lock, Mail, User, Phone, ArrowRight, Check } from 'lucide-react';
import type { RegisterRequest } from '../../../../shared/api/dto/auth.dto';
import type { RegisterFormErrors } from '../authValidation';

interface Props {
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
  formData: RegisterRequest;
  handleChange: (event: ChangeEvent<HTMLInputElement>) => void;
  errors: RegisterFormErrors;
  setErrors: Dispatch<SetStateAction<RegisterFormErrors>>;
  showPassword: boolean;
  setShowPassword: (value: boolean) => void;
  showConfirmPassword: boolean;
  setShowConfirmPassword: (value: boolean) => void;
  agreeTerms: boolean;
  setAgreeTerms: (value: boolean) => void;
  isLoading: boolean;
  passwordStrength: number;
  hasMinLength: boolean;
  hasUpperCase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

export function RegisterForm({
  handleSubmit,
  formData,
  handleChange,
  errors,
  setErrors,
  showPassword,
  setShowPassword,
  showConfirmPassword,
  setShowConfirmPassword,
  agreeTerms,
  setAgreeTerms,
  isLoading,
  passwordStrength,
  hasMinLength,
  hasUpperCase,
  hasNumber,
  hasSpecialChar,
}: Props) {
  return (
    <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
      {/* Full Name */}
      <div>
        <label
          htmlFor="reg-fullName"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1"
        >
          Họ và tên <span className="text-red-400">*</span>
        </label>
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <User className="w-4 h-4" />
          </span>
          <input
            id="reg-fullName"
            type="text"
            name="fullName"
            autoComplete="name"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="Nguyễn Văn A"
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm text-white placeholder-slate-500 transition-all focus:outline-none focus:ring-2 ${
              errors.fullName
                ? 'border-red-500/80 bg-red-950/20 focus:ring-red-500/30'
                : 'border-slate-800 bg-slate-800/50 hover:bg-slate-800/80 focus:border-blue-500 focus:ring-blue-500/20'
            }`}
          />
        </div>
        {errors.fullName && <p className="mt-1 text-xs text-red-400 font-medium">{errors.fullName}</p>}
      </div>
    
      {/* Email & Phone Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="reg-email"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1"
          >
            Email <span className="text-red-400">*</span>
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <Mail className="w-4 h-4" />
            </span>
            <input
              id="reg-email"
              type="email"
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="name@example.com"
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm text-white placeholder-slate-500 transition-all focus:outline-none focus:ring-2 ${
                errors.email
                  ? 'border-red-500/80 bg-red-950/20 focus:ring-red-500/30'
                  : 'border-slate-800 bg-slate-800/50 hover:bg-slate-800/80 focus:border-blue-500 focus:ring-blue-500/20'
              }`}
            />
          </div>
          {errors.email && <p className="mt-1 text-xs text-red-400 font-medium">{errors.email}</p>}
        </div>
    
        <div>
          <label
            htmlFor="reg-phone"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1"
          >
            Số điện thoại
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <Phone className="w-4 h-4" />
            </span>
            <input
              id="reg-phone"
              type="tel"
              name="phone"
              autoComplete="tel"
              value={formData.phone}
              onChange={handleChange}
              placeholder="0912345678"
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm text-white placeholder-slate-500 transition-all focus:outline-none focus:ring-2 ${
                errors.phone
                  ? 'border-red-500/80 bg-red-950/20 focus:ring-red-500/30'
                  : 'border-slate-800 bg-slate-800/50 hover:bg-slate-800/80 focus:border-blue-500 focus:ring-blue-500/20'
              }`}
            />
          </div>
          {errors.phone && <p className="mt-1 text-xs text-red-400 font-medium">{errors.phone}</p>}
        </div>
      </div>
    
      {/* Password */}
      <div>
        <label
          htmlFor="reg-password"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1"
        >
          Mật khẩu <span className="text-red-400">*</span>
        </label>
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <Lock className="w-4 h-4" />
          </span>
          <input
            id="reg-password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="new-password"
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
            className={`w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm text-white placeholder-slate-500 transition-all focus:outline-none focus:ring-2 ${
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
    
        {/* Password Strength Meter & Interactive Checklist */}
        {formData.password && (
          <div className="mt-2 space-y-2 p-2.5 rounded-xl bg-slate-800/40 border border-slate-800">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Độ an toàn mật khẩu:</span>
              <span
                className={`font-semibold ${
                  passwordStrength <= 1
                    ? 'text-red-400'
                    : passwordStrength <= 2
                    ? 'text-amber-400'
                    : passwordStrength <= 3
                    ? 'text-blue-400'
                    : 'text-emerald-400'
                }`}
              >
                {passwordStrength <= 1
                  ? 'Yếu'
                  : passwordStrength <= 2
                  ? 'Trung bình'
                  : passwordStrength <= 3
                  ? 'Khá'
                  : 'Mạnh & An toàn'}
              </span>
            </div>
    
            {/* Progress bars */}
            <div className="flex gap-1.5 h-1.5 w-full">
              <div
                className={`h-full flex-1 rounded-full transition-all duration-300 ${
                  passwordStrength >= 1 ? 'bg-red-500' : 'bg-slate-700'
                }`}
              ></div>
              <div
                className={`h-full flex-1 rounded-full transition-all duration-300 ${
                  passwordStrength >= 2 ? 'bg-amber-500' : 'bg-slate-700'
                }`}
              ></div>
              <div
                className={`h-full flex-1 rounded-full transition-all duration-300 ${
                  passwordStrength >= 3 ? 'bg-blue-500' : 'bg-slate-700'
                }`}
              ></div>
              <div
                className={`h-full flex-1 rounded-full transition-all duration-300 ${
                  passwordStrength >= 4 ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              ></div>
            </div>
    
            {/* Checklist criteria */}
            <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10px]">
              <div className={`flex items-center gap-1.5 ${hasMinLength ? 'text-emerald-400' : 'text-slate-400'}`}>
                <Check className={`w-3 h-3 ${hasMinLength ? 'text-emerald-400' : 'text-slate-600'}`} />
                <span>Tối thiểu 6 ký tự</span>
              </div>
              <div className={`flex items-center gap-1.5 ${hasUpperCase ? 'text-emerald-400' : 'text-slate-400'}`}>
                <Check className={`w-3 h-3 ${hasUpperCase ? 'text-emerald-400' : 'text-slate-600'}`} />
                <span>Chữ hoa (A-Z)</span>
              </div>
              <div className={`flex items-center gap-1.5 ${hasNumber ? 'text-emerald-400' : 'text-slate-400'}`}>
                <Check className={`w-3 h-3 ${hasNumber ? 'text-emerald-400' : 'text-slate-600'}`} />
                <span>Chữ số (0-9)</span>
              </div>
              <div className={`flex items-center gap-1.5 ${hasSpecialChar ? 'text-emerald-400' : 'text-slate-400'}`}>
                <Check className={`w-3 h-3 ${hasSpecialChar ? 'text-emerald-400' : 'text-slate-600'}`} />
                <span>Ký tự đặc biệt (@$!%*?&#)</span>
              </div>
            </div>
          </div>
        )}
    
        {errors.password && <p className="mt-1 text-xs text-red-400 font-medium">{errors.password}</p>}
      </div>
    
      {/* Confirm Password */}
      <div>
        <label
          htmlFor="reg-confirmPassword"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1"
        >
          Xác nhận mật khẩu <span className="text-red-400">*</span>
        </label>
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <Lock className="w-4 h-4" />
          </span>
          <input
            id="reg-confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            name="confirmPassword"
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="••••••••"
            className={`w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm text-white placeholder-slate-500 transition-all focus:outline-none focus:ring-2 ${
              errors.confirmPassword
                ? 'border-red-500/80 bg-red-950/20 focus:ring-red-500/30'
                : 'border-slate-800 bg-slate-800/50 hover:bg-slate-800/80 focus:border-blue-500 focus:ring-blue-500/20'
            }`}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-300 transition focus:outline-none"
            aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          >
            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="mt-1 text-xs text-red-400 font-medium">{errors.confirmPassword}</p>
        )}
      </div>
    
      {/* Terms and Conditions Checkbox */}
      <div className="pt-1">
        <div className="flex items-start gap-2">
          <input
            id="agreeTerms"
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => {
              setAgreeTerms(e.target.checked);
              if (errors.terms) setErrors((prev) => ({ ...prev, terms: undefined }));
            }}
            className="w-4 h-4 mt-0.5 rounded border-slate-700 bg-slate-800 text-blue-600 focus:ring-blue-500/30 cursor-pointer shrink-0"
          />
          <label htmlFor="agreeTerms" className="text-xs text-slate-400 cursor-pointer select-none leading-relaxed">
            Tôi đồng ý với{' '}
            <a href="#terms" className="text-blue-400 hover:underline">
              Điều khoản dịch vụ
            </a>{' '}
            và{' '}
            <a href="#privacy" className="text-blue-400 hover:underline">
              Chính sách bảo mật
            </a>{' '}
            của TechStore.
          </label>
        </div>
        {errors.terms && <p className="mt-1 text-xs text-red-400 font-medium">{errors.terms}</p>}
      </div>
    
      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full mt-2 py-3.5 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 disabled:opacity-60 text-white font-semibold rounded-xl text-sm shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all duration-200 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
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
            <span>Đang xử lý đăng ký...</span>
          </>
        ) : (
          <>
            <span>Đăng ký tài khoản TechStore</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}
