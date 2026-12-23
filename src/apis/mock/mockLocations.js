/** Thực hiện xử lý district. */
const district = (id, name, wards) => ({ id, name, wards: wards.map(([id, name]) => ({ id, name })) });
export const locations = [
  { id: 'hn', name: 'Hà Nội', districts: [
    district('hoan-kiem', 'Hoàn Kiếm', [['hang-bac', 'Hàng Bạc'], ['hang-dao', 'Hàng Đào']]),
    district('cau-giay', 'Cầu Giấy', [['dich-vong', 'Dịch Vọng']]),
  ] },
  { id: 'hcm', name: 'TP. Hồ Chí Minh', districts: [
    district('q1', 'Quận 1', [['ben-nghe', 'Bến Nghé'], ['ben-thanh', 'Bến Thành']]),
    district('q3', 'Quận 3', [['vo-thi-sau', 'Võ Thị Sáu']]),
  ] },
  { id: 'dn', name: 'Đà Nẵng', districts: [
    district('hai-chau', 'Hải Châu', [['thach-thang', 'Thạch Thang'], ['hoa-thuan', 'Hòa Thuận Tây']]),
  ] },
];
/** Mô tả địa chỉ. */
export function describeAddress(value) {
  const province = locations.find(item => item.id === value.provinceId);
  const district = province?.districts.find(item => item.id === value.districtId);
  const ward = district?.wards.find(item => item.id === value.wardId);
  return [value.streetAddress.trim(), ward.name, district.name, province.name].join(', ');
}
