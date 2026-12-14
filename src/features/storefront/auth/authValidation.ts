import type { LoginRequest, RegisterRequest } from '../../../shared/api/dto/auth.dto';

export type LoginFormErrors = Partial<Record<keyof LoginRequest, string>>;

export type RegisterFormErrors = Partial<Record<keyof RegisterRequest | 'terms', string>>;

export function validateLoginForm(formData: LoginRequest): LoginFormErrors {
  const newErrors: Partial<Record<keyof LoginRequest, string>> = {};

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!formData.email.trim()) {
    newErrors.email = 'Vui lòng nhập địa chỉ email';
  } else if (!emailRegex.test(formData.email)) {
    newErrors.email = 'Định dạng email không hợp lệ';
  }

  if (!formData.password) {
    newErrors.password = 'Vui lòng nhập mật khẩu';
  } else if (formData.password.length < 6) {
    newErrors.password = 'Mật khẩu phải có tối thiểu 6 ký tự';
  }

  return newErrors;
}

export function validateRegisterForm(formData: RegisterRequest, agreeTerms: boolean): RegisterFormErrors {
  const newErrors: Partial<Record<keyof RegisterRequest | 'terms', string>> = {};

  if (!formData.fullName.trim()) {
    newErrors.fullName = 'Họ và tên không được để trống';
  } else if (formData.fullName.length > 100) {
    newErrors.fullName = 'Họ và tên tối đa 100 ký tự';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!formData.email.trim()) {
    newErrors.email = 'Địa chỉ email không được để trống';
  } else if (!emailRegex.test(formData.email)) {
    newErrors.email = 'Định dạng email không hợp lệ';
  }

  if (formData.phone && !/^(0[3|5|7|8|9])+([0-9]{8})$/.test(formData.phone)) {
    newErrors.phone = 'Số điện thoại phải gồm 10 chữ số chuẩn Việt Nam';
  }

  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{6,}$/;
  if (!formData.password) {
    newErrors.password = 'Mật khẩu không được để trống';
  } else if (!passwordRegex.test(formData.password)) {
    newErrors.password = 'Cần tối thiểu 6 ký tự gồm chữ hoa, chữ thường, số và ký tự đặc biệt';
  }

  if (!formData.confirmPassword) {
    newErrors.confirmPassword = 'Vui lòng xác nhận lại mật khẩu';
  } else if (formData.password !== formData.confirmPassword) {
    newErrors.confirmPassword = 'Mật khẩu xác nhận không trùng khớp';
  }

  if (!agreeTerms) {
    newErrors.terms = 'Bạn cần đồng ý với Điều khoản dịch vụ & Chính sách bảo mật';
  }

  return newErrors;
}
