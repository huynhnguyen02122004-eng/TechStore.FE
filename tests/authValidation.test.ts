import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateLoginForm, validateRegisterForm } from '../src/features/storefront/auth/authValidation.ts';

test('login preserves required errors, raw email validation and minimum password length', () => {
  assert.deepEqual(validateLoginForm({ email: '', password: '' }), {
    email: 'Vui lòng nhập địa chỉ email', password: 'Vui lòng nhập mật khẩu',
  });
  assert.deepEqual(validateLoginForm({ email: ' user@example.com ', password: '12345' }), {
    email: 'Định dạng email không hợp lệ', password: 'Mật khẩu phải có tối thiểu 6 ký tự',
  });
  assert.deepEqual(validateLoginForm({ email: 'user@example.com', password: '123456' }), {});
});

const validRegistration = {
  fullName: 'Nguyễn An', email: 'an@example.com', phone: '', password: 'Aa1@bc', confirmPassword: 'Aa1@bc',
};

test('registration retains optional phone, name length, confirmation and explicit terms consent', () => {
  assert.deepEqual(validateRegisterForm(validRegistration, true), {});
  assert.deepEqual(validateRegisterForm({ ...validRegistration, phone: '0912345678' }, true), {});
  const errors = validateRegisterForm({ ...validRegistration, fullName: 'a'.repeat(101), phone: '123', confirmPassword: 'different' }, false);
  assert.deepEqual(errors, {
    fullName: 'Họ và tên tối đa 100 ký tự',
    phone: 'Số điện thoại phải gồm 10 chữ số chuẩn Việt Nam',
    confirmPassword: 'Mật khẩu xác nhận không trùng khớp',
    terms: 'Bạn cần đồng ý với Điều khoản dịch vụ & Chính sách bảo mật',
  });
});

test('registration keeps all existing password requirements and required-field error precedence', () => {
  for (const password of ['aa1@bc', 'AA1@BC', 'Aa@bcd', 'Aa1bcd', 'Aa1@b', 'Aa1@bc ']) {
    assert.equal(validateRegisterForm({ ...validRegistration, password }, true).password,
      'Cần tối thiểu 6 ký tự gồm chữ hoa, chữ thường, số và ký tự đặc biệt');
  }
  const errors = validateRegisterForm({ fullName: ' ', email: '', phone: '', password: '', confirmPassword: '' }, false);
  assert.equal(errors.fullName, 'Họ và tên không được để trống');
  assert.equal(errors.email, 'Địa chỉ email không được để trống');
  assert.equal(errors.password, 'Mật khẩu không được để trống');
  assert.equal(errors.confirmPassword, 'Vui lòng xác nhận lại mật khẩu');
});
