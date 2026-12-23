import { emailError, normalizeEmail, normalizePhone, phoneError } from '../../utils/customerValidation';

const storageKey = 'may-studio-customer-db-v1';
// Băm đơn giản chỉ dành cho dữ liệu giả trong trình duyệt.
/** Thực hiện chức năng mock hash. */
export function mockHash(value) {
  let hash = 2166136261;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(16);
}
/** Đặt lại mock db. */
export function resetMockDb() {
  const user = { id: 'demo', fullName: 'Nguyễn Minh An', displayName: 'Minh An', email: 'demo@shop.vn',
    phone: '+84912345678', avatarUrl: null, passwordHash: mockHash('demo:Demo1234') };
  const base = { userId: user.id, recipientName: user.fullName, phone: user.phone, provinceId: 'hcm', districtId: 'q1', wardId: 'ben-nghe' };
  const db = { users: [user], challenges: {}, grants: {}, sends: {}, sessions: {}, addresses: [
    { ...base, id: 'addr-home', streetAddress: '12 Nguyễn Huệ', type: 'home', isDefault: true },
    { ...base, id: 'addr-office', streetAddress: '28 Đồng Khởi', type: 'office', isDefault: false },
  ] };
  db.addresses.forEach(address => { address.fullAddress = address.streetAddress + ', Bến Nghé, Quận 1, TP. Hồ Chí Minh'; });
  saveDb(db);
  return db;
}
/** Lưu db. */
export function saveDb(db) { localStorage.setItem(storageKey, JSON.stringify(db)); }
/** Đọc db. */
export function readDb() {
  const stored = localStorage.getItem(storageKey);
  return stored ? JSON.parse(stored) : resetMockDb();
}

// Older storefront sessions keep their original login in username even after
// the customer edits the email/phone displayed on their local profile.
/** Thực hiện chức năng storefront hồ sơ. */
export function storefrontProfile(db, account) {
  const sourceId = String(account.id ?? account._id ?? '').trim();
  const login = normalizeEmail(account.username || account.email || account.phone);
  if (!sourceId && !login) return null;
  const key = sourceId ? 'storefront:id:' + sourceId : 'storefront:login:' + login;
  const records = db.storefrontProfiles ??= [];
  const existing = records.find(record => record.id === key);
  if (existing) return existing;

  const email = [account.email, login].find(value => value && !emailError(value));
  const phone = [account.phone, account.phoneNumber, login].find(value => value && !phoneError(value));
  const profile = {
    id: key,
    sourceId: sourceId || login,
    sourceLogin: login,
    fullName: account.fullName || account.name || '',
    displayName: account.displayName ?? (emailError(login) && phoneError(login) ? account.username || '' : ''),
    email: email ? normalizeEmail(email) : null,
    phone: phone ? normalizePhone(phone) : null,
    avatarUrl: account.avatarUrl || null,
  };
  records.push(profile);
  return profile;
}
