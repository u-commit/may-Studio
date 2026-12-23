/** Chuẩn hóa email. */
export const normalizeEmail = value => String(value ?? '').trim().toLowerCase();
/** Chuẩn hóa số điện thoại. */
export const normalizePhone = value => String(value ?? '').trim().replace(/^0/, '+84');

/** Thực hiện chức năng email lỗi. */
export function emailError(value = '') {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Nhập địa chỉ email hợp lệ.';
}
/** Thực hiện chức năng số điện thoại lỗi. */
export function phoneError(value) {
  return /^\+84(?:3[2-9]|5[25689]|7[06789]|8[1-9]|9[0-46-9])\d{7}$/.test(normalizePhone(value)) ? '' : 'Nhập số di động Việt Nam hợp lệ.';
}
/** Thực hiện chức năng tên lỗi. */
export function nameError(value = '') {
  return typeof value === 'string' && value.trim().length <= 80 && /^\p{L}[\p{L}\p{M} '’-]*$/u.test(value.trim()) ? '' : 'Nhập tên tối đa 80 ký tự, chỉ dùng chữ, khoảng trắng, dấu nháy hoặc gạch nối.';
}
/** Thực hiện chức năng mật khẩu lỗi. */
export function passwordError(value = '') {
  return typeof value === 'string' && value.length >= 8 && /\p{L}/u.test(value) && /\d/.test(value) ? '' : 'Mật khẩu cần ít nhất 8 ký tự, có chữ và số.';
}
/** Thực hiện xử lý code lỗi. */
export const codeError = value => /^\d{6}$/.test(value) ? '' : 'Nhập mã xác minh gồm 6 chữ số.';
/** Thực hiện xử lý contact lỗi. */
export const contactError = (method, value) => method === 'email' ? emailError(value) : phoneError(value);
/** Thực hiện chức năng ảnh đại diện lỗi. */
export function avatarError(file) {
  if (!file?.size) return 'Chọn một tệp ảnh có nội dung.';
  if (!['image/png', 'image/jpeg'].includes(file.type)) return 'Chỉ chấp nhận ảnh JPG hoặc PNG.';
  return file.size > 1024 * 1024 ? 'Ảnh vượt quá 1 MB.' : '';
}
/** Thực hiện chức năng địa chỉ errors. */
export function addressErrors(address, locations) {
  const province = locations.find(item => item.id === address.provinceId);
  const district = province?.districts.find(item => item.id === address.districtId);
  const ward = district?.wards.find(item => item.id === address.wardId);
  return Object.fromEntries(Object.entries({
    recipientName: nameError(address.recipientName),
    phone: phoneError(address.phone),
    provinceId: !province && 'Chọn tỉnh hoặc thành phố.',
    districtId: !district && 'Chọn quận hoặc huyện.',
    wardId: !ward && 'Chọn phường hoặc xã.',
    streetAddress: !address.streetAddress?.trim() && 'Nhập số nhà và tên đường.',
    type: !['home', 'office'].includes(address.type) && 'Chọn loại địa chỉ.',
  }).filter(([, error]) => error));
}
/** Che một phần contact. */
export function maskContact(method, value) {
  if (!value) return 'Chưa thêm';
  if (method === 'phone') return '*******' + value.slice(-2);
  const [name, domain] = value.split('@');
  return name.slice(0, 2) + '***@' + domain;
}
