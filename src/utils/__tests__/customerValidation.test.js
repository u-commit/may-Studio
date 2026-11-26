import * as v from '../customerValidation';
import { address } from '../../../tests/customer/fixtures';
import { locations } from '../../apis/mock/mockLocations';
test.each([
  ['emailError', 'an@shop.vn'], ['phoneError', '0912345678'], ['phoneError', '+84912345678'],
  ['nameError', 'Đặng Thị Thu Ánh'], ['passwordError', 'Demo1234'], ['codeError', '000123'],
])('nên chấp nhận khi %s nhận %s', (fn, value) => expect(v[fn](value)).toBe(''));
test.each(Object.entries({
  emailError: ['user', 'a@', 'a@vn', 'a b@shop.vn', '', 'a'.repeat(250) + '@shop.vn'],
  phoneError: ['091234567', '09123456789', '09123a5678', '0112345678', ''],
  nameError: ['', '   ', 'Á'.repeat(81), 'An<script>'], passwordError: ['A12', 'abcdefgh', '12345678'],
  codeError: ['12345', '12345a'],
}).flatMap(([fn, values]) => values.map(value => [fn, value])))('nên báo lỗi khi %s nhận %s', (fn, value) => expect(v[fn](value)).toBeTruthy());
test.each([['image/png', 1, true], ['image/jpeg', 1048576, true], ['image/gif', 1, false], ['application/pdf', 1, false], ['image/png', 1048577, false], ['image/png', 0, false]])(
  'nên kiểm tra ảnh khi kiểu %s và kích thước %i', (type, size, valid) => expect(!v.avatarError({ type, size })).toBe(valid));
test.each(['provinceId', 'districtId', 'wardId', 'recipientName', 'phone', 'streetAddress', 'type'])('nên báo lỗi đúng ô khi thiếu %s', key => {
  expect(v.addressErrors({ ...address, [key]: '' }, locations)).toHaveProperty(key);
});
