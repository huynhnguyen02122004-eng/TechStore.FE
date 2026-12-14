import { RegisterForm } from './components/RegisterForm';
import { RegisterShowcase } from './components/RegisterShowcase';
import { validateRegisterForm } from './authValidation';
import { getAuthErrorResponse } from './authErrors';
import { useState, type FC, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { authService } from '../../../shared/api/endpoints/authApi';
import { saveAuthSession } from '../../../shared/auth/authSession';
import type { RegisterRequest } from '../../../shared/api/dto/auth.dto';
import { addOrIncrementAccountCartItem, getAccountCart, type CartResponse } from '../cart';

export const RegisterPage: FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const returnUrl = searchParams.get('returnUrl');
  const addVariantId = searchParams.get('addVariantId');
  const redirectAfterRegister = returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/';
  const loginParams = new URLSearchParams();
  if (returnUrl) loginParams.set('returnUrl', returnUrl);
  if (addVariantId) loginParams.set('addVariantId', addVariantId);
  const loginUrl = `/login${loginParams.size ? `?${loginParams.toString()}` : ''}`;

  const [formData, setFormData] = useState<RegisterRequest>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof RegisterRequest | 'terms', string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Tính toán tiêu chí mật khẩu
  const hasMinLength = formData.password.length >= 6;
  const hasUpperCase = /[A-Z]/.test(formData.password);
  const hasNumber = /[0-9]/.test(formData.password);
  const hasSpecialChar = /[@$!%*?&#]/.test(formData.password);

  const calculatePasswordStrength = (): number => {
    let score = 0;
    if (hasMinLength) score++;
    if (hasUpperCase) score++;
    if (hasNumber) score++;
    if (hasSpecialChar) score++;
    return score;
  };

  const passwordStrength = calculatePasswordStrength();

  const validateForm = (): boolean => {
    const newErrors = validateRegisterForm(formData, agreeTerms);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof RegisterRequest]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (serverError) setServerError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setServerError(null);

    try {
      const payload: RegisterRequest = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        phone: formData.phone?.trim() ? formData.phone.trim() : undefined,
      };

      const response = await authService.register(payload);

      saveAuthSession(response, true);
      let accountCart: CartResponse | undefined;
      try {
        accountCart = await getAccountCart(response.accessToken);
      } catch {
        // The account cart page will retry loading the API cart after navigation.
      }
      if (addVariantId) {
        try {
          await addOrIncrementAccountCartItem(response.accessToken, addVariantId, 1, accountCart);
        } catch {
          navigate('/cart?cartError=add', { replace: true });
          return;
        }
      }
      navigate(redirectAfterRegister, {
        replace: true,
        state: addVariantId ? { accountCartItemAdded: true } : undefined,
      });
    } catch (error: unknown) {
      const response = getAuthErrorResponse(error);
      if (response) {
        const { status, data } = response;
        if (status === 409) {
          setServerError(data?.detail || 'Email đã tồn tại trong hệ thống. Vui lòng sử dụng email khác.');
        } else if (status === 400) {
          setServerError(data?.detail || 'Dữ liệu đăng ký không hợp lệ. Vui lòng kiểm tra lại.');
        } else {
          setServerError('Đã xảy ra sự cố từ máy chủ. Vui lòng thử lại sau.');
        }
      } else {
        setServerError('Không thể kết nối đến máy chủ API. Vui lòng kiểm tra mạng.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-3 sm:p-6 lg:p-8 relative overflow-hidden font-sans selection:bg-blue-500 selection:text-white">
      {/* Background Decorative Mesh & Glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none -translate-y-1/2"></div>
      <div className="absolute bottom-0 left-1/4 w-[30rem] h-[30rem] bg-indigo-600/15 rounded-full blur-3xl pointer-events-none translate-y-1/3"></div>
      <div className="absolute top-1/2 left-10 w-72 h-72 bg-violet-600/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none"></div>

      <div className="max-w-5xl w-full bg-slate-900/90 backdrop-blur-2xl rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-slate-800 relative z-10">
        {/* Left Column: Brand & VIP Perks Banner */}
        <RegisterShowcase />

        {/* Right Column: Register Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-slate-900/60">
          {/* Header & Switch Tabs */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex p-1 bg-slate-800/80 rounded-xl border border-slate-700/70">
                <Link
                  to={loginUrl}
                  className="px-4 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white transition"
                >
                  Đăng nhập
                </Link>
                <button
                  type="button"
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white shadow-sm"
                >
                  Đăng ký
                </button>
              </div>
              <Link to="/" className="text-xs text-slate-400 hover:text-blue-400 transition flex items-center gap-1">
                Về trang chủ <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Tạo tài khoản mới</h1>
            <p className="text-sm text-slate-400 mt-1">
              Điền thông tin bên dưới để trở thành thành viên chính thức của TechStore
            </p>
          </div>

          {/* Social Logins */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <button
              type="button"
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 text-white text-xs font-semibold transition active:scale-[0.98] shadow-sm"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Google</span>
            </button>

            <button
              type="button"
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 text-white text-xs font-semibold transition active:scale-[0.98] shadow-sm"
            >
              <svg className="w-4 h-4 fill-current text-white" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.79 1.06-1.88.94-2.98-.95.04-2.14.64-2.81 1.43-.59.68-1.11 1.79-.97 2.87 1.06.08 2.18-.54 2.84-1.32z" />
              </svg>
              <span>Apple</span>
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center mb-5">
            <div className="w-full border-t border-slate-800"></div>
            <span className="bg-slate-900 px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider relative z-10">
              hoặc đăng ký bằng email
            </span>
          </div>

          {/* Server Error Alert */}
          {serverError && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-red-400 text-xs shadow-sm animate-shake"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span className="leading-relaxed">{serverError}</span>
            </div>
          )}

          {/* Registration Form */}
          <RegisterForm
          handleSubmit={handleSubmit}
          formData={formData}
          handleChange={handleChange}
          errors={errors}
          setErrors={setErrors}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          showConfirmPassword={showConfirmPassword}
          setShowConfirmPassword={setShowConfirmPassword}
          agreeTerms={agreeTerms}
          setAgreeTerms={setAgreeTerms}
          isLoading={isLoading}
          passwordStrength={passwordStrength}
          hasMinLength={hasMinLength}
          hasUpperCase={hasUpperCase}
          hasNumber={hasNumber}
          hasSpecialChar={hasSpecialChar}
        />

          {/* Bottom Switcher */}
          <div className="mt-6 text-center text-xs text-slate-400">
            Đã có tài khoản TechStore?{' '}
            <Link to={loginUrl} className="font-semibold text-blue-400 hover:text-blue-300 hover:underline">
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
