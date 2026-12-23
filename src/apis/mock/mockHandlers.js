import { mockHash, readDb, saveDb, storefrontProfile } from './mockDb';
import { locations, describeAddress } from './mockLocations';
import {
  addressErrors,
  avatarError,
  codeError,
  contactError,
  emailError,
  nameError,
  normalizeEmail,
  normalizePhone,
  passwordError,
  phoneError,
} from '../../utils/customerValidation';
import {
  DEMO_ADMIN_CREDENTIALS,
  DEMO_SHIPPER_CREDENTIALS,
} from '../../config/auth';
import { getOrders, placeOrder } from '../../utils/orderStore';
import { applyProductChanges } from '../../utils/productStore';
import { getCartItems } from '../../utils/cartStore';
import { getJSON } from '../../utils/storage';
import { SESSION_KEY } from '../../contexts/authContext';
import { isCustomerClosed } from '../../utils/customerStore';

const minute = 60000;
const hour = 60 * minute;
/** Thực hiện xử lý mã định danh. */
const id = () => crypto.randomUUID();
/** Tạo lỗi. */
function fail(status, message, field, code) {
  throw Object.assign(new Error(message), {
    status,
    code,
    details: field ? { field } : {},
  });
}
/** Kiểm tra. */
function check(message, field) {
  if (message) fail(400, message, field);
}
/** Thực hiện chức năng hồ sơ. */
function profile(user) {
  const { id, fullName, displayName, avatarUrl, email, phone } = user;
  return {
    id: user.sourceId ?? id,
    fullName,
    displayName,
    avatarUrl,
    email,
    phone,
  };
}
/** Thực hiện chức năng phiên đăng nhập. */
function session(db, user) {
  const accessToken = 'mock-customer-' + id();
  db.sessions[accessToken] = {
    userId: user.id,
    expires: Date.now() + 24 * hour,
  };
  return { accessToken, customer: profile(user) };
}
/** Thực hiện chức năng contact. */
function contact(db, method, input) {
  check(
    !['email', 'phone'].includes(method) && 'Chọn email hoặc số điện thoại.',
    'method'
  );
  check(contactError(method, input), method);
  const value =
    method === 'email' ? normalizeEmail(input) : normalizePhone(input);
  const customers = db.users.concat(db.storefrontProfiles ?? []);
  if (
    customers.some((user) => user[method] === value) ||
    [DEMO_ADMIN_CREDENTIALS.email, DEMO_SHIPPER_CREDENTIALS.email].includes(
      value
    )
  ) {
    fail(
      409,
      (method === 'email' ? 'Email' : 'Số điện thoại') +
        ' này đã được sử dụng.',
      method,
      method.toUpperCase() + '_ALREADY_EXISTS'
    );
  }
  return value;
}
/** Thực hiện chức năng thử thách OTP. */
function challenge(
  db,
  method,
  input,
  purpose,
  userId,
  existingContact = false
) {
  let value;
  if (existingContact) {
    check(contactError(method, input), method);
    value = method === 'email' ? normalizeEmail(input) : normalizePhone(input);
  } else {
    value = contact(db, method, input);
  }
  const now = Date.now();
  /** Thực hiện xử lý sends. */
  const sends = (db.sends[value] ?? []).filter((time) => time > now - hour);
  if (sends.length >= 5)
    fail(429, 'Đã gửi 5 mã trong một giờ. Vui lòng thử lại sau.');
  const previous = Object.values(db.challenges).filter(
    (item) =>
      item.value === value && item.purpose === purpose && item.userId === userId
  );
  if (previous.some((item) => item.lockedUntil > now))
    fail(429, 'Đã nhập sai 5 lần. Hãy thử lại sau 5 phút.');
  previous.forEach((item) => {
    delete db.challenges[item.challengeId];
  });
  const challengeId = id();
  const random = crypto.getRandomValues(new Uint32Array(1))[0];
  const debugOtp = String(random % 1000000).padStart(6, '0');
  const expires = now + 5 * minute;
  db.sends[value] = [...sends, now];
  db.challenges[challengeId] = {
    challengeId,
    method,
    value,
    purpose,
    userId,
    hash: mockHash(debugOtp),
    expires,
    failures: 0,
  };
  console.info('Mã OTP (chỉ để thử):', debugOtp);
  return {
    challengeId,
    debugOtp,
    expiresAt: new Date(expires).toISOString(),
    resendAvailableAt: new Date(now + minute).toISOString(),
  };
}
/** Xác minh. */
function verify(db, body, purpose, userId, existingContact = false) {
  const item = db.challenges[body.challengeId];
  if (!item || item.purpose !== purpose || item.userId !== userId)
    fail(400, 'Mã xác minh không hợp lệ.', 'code');
  if (item.lockedUntil > Date.now())
    fail(429, 'Đã nhập sai 5 lần. Hãy thử lại sau 5 phút.', 'code');
  if (item.expires <= Date.now())
    fail(400, 'Mã đã hết hạn. Vui lòng gửi lại mã.', 'code');
  if (codeError(body.code) || mockHash(body.code) !== item.hash) {
    if (++item.failures >= 5) item.lockedUntil = Date.now() + 5 * minute;
    saveDb(db);
    fail(
      item.lockedUntil ? 429 : 400,
      item.lockedUntil
        ? 'Đã nhập sai 5 lần. Hãy thử lại sau 5 phút.'
        : 'Mã xác minh chưa đúng.',
      'code'
    );
  }
  if (!existingContact) contact(db, item.method, item.value);
  delete db.challenges[item.challengeId];
  return item;
}
/** Gửi yêu cầu mật khẩu reset. */
function requestPasswordReset(db, identifier) {
  const method = String(identifier ?? '').includes('@') ? 'email' : 'phone';
  check(contactError(method, identifier), method);
  const value =
    method === 'email'
      ? normalizeEmail(identifier)
      : normalizePhone(identifier);
  const user = db.users.find((customer) => customer[method] === value);
  if (!user) fail(404, 'Không tìm thấy tài khoản với thông tin này.');
  return challenge(db, method, value, 'password-reset', user.id, true);
}
/** Đặt lại mật khẩu. */
function resetPassword(db, body) {
  check(passwordError(body.password), 'password');
  const item = db.challenges[body.challengeId];
  if (!item || item.purpose !== 'password-reset')
    fail(400, 'Mã xác minh không hợp lệ.', 'code');
  const grant = verify(db, body, 'password-reset', item.userId, true);
  const user = db.users.find((customer) => customer.id === grant.userId);
  if (!user) fail(404, 'Không tìm thấy tài khoản với thông tin này.');
  user.passwordHash = mockHash(user.id + ':' + body.password);
  return { reset: true };
}
/** Đăng ký. */
function register(db, body) {
  if (!body.registrationToken)
    return challenge(db, body.method, body[body.method], 'register', null);
  const grant = db.grants[body.registrationToken];
  check((!grant || grant.expires <= Date.now()) && 'Phiên đăng ký đã hết hạn.');
  check(passwordError(body.password), 'password');
  check(nameError(body.fullName), 'fullName');
  check(phoneError(body.phone), 'phone');
  contact(db, grant.method, grant.value);
  const normalizedPhone = normalizePhone(body.phone);
  contact(db, 'phone', normalizedPhone);
  const user = {
    id: id(),
    email: null,
    phone: normalizedPhone,
    avatarUrl: null,
    fullName: body.fullName.trim(),
    displayName: '',
    [grant.method]: grant.value,
  };
  user.passwordHash = mockHash(user.id + ':' + body.password);
  db.users.push(user);
  delete db.grants[body.registrationToken];
  return session(db, user);
}
/** Đăng nhập. */
function login(db, { identifier, password }) {
  check((!identifier || !password) && 'Nhập thông tin đăng nhập.');
  if (normalizeEmail(identifier) === DEMO_SHIPPER_CREDENTIALS.email) {
    if (password !== DEMO_SHIPPER_CREDENTIALS.password)
      fail(401, 'Email hoặc mật khẩu shipper không đúng.');
    return {
      accessToken: 'demo-shipper-session',
      customer: {
        id: DEMO_SHIPPER_CREDENTIALS.id,
        name: DEMO_SHIPPER_CREDENTIALS.name,
        email: DEMO_SHIPPER_CREDENTIALS.email,
        role: 'shipper',
      },
    };
  }
  const user = db.users.find(
    (item) =>
      item.email === normalizeEmail(identifier) ||
      item.phone === normalizePhone(identifier)
  );
  if (!user || mockHash(user.id + ':' + password) !== user.passwordHash)
    fail(401, 'Email, số điện thoại hoặc mật khẩu chưa đúng.');
  requireOpenAccount(user);
  return session(db, user);
}

/** Thực hiện chức năng require open tài khoản. */
function requireOpenAccount(user) {
  const account = { ...profile(user), username: user.sourceLogin };
  if (isCustomerClosed(account))
    fail(403, 'Tài khoản này đã bị đóng.', undefined, 'ACCOUNT_CLOSED');
}

const legacyProfileOperations = new Set([
  'getProfile',
  'updateProfile',
  'uploadAvatar',
  'changeEmail',
  'verifyEmail',
  'changePhone',
  'verifyPhone',
]);

/** Thực hiện chức năng authenticated khách hàng. */
function authenticatedCustomer(db, token, operation) {
  const active = Object.hasOwn(db.sessions, token) && db.sessions[token];
  if (active) {
    const customer = db.users.find((user) => user.id === active.userId);
    if (!customer || active.expires <= Date.now())
      fail(401, 'Phiên đăng nhập đã hết hạn.');
    return customer;
  }

  // Existing storefront sessions come from the legacy login service. Only the
  // matching current browser session can read/write its separate mock profile.
  const current = getJSON(SESSION_KEY, null);
  const account = current?.user;
  const role = String(account?.role ?? account?.roleName ?? '').toLowerCase();
  if (
    typeof token === 'string' &&
    token.trim() &&
    current?.token === token &&
    !token.startsWith('mock-customer-') &&
    legacyProfileOperations.has(operation) &&
    ['user', 'customer'].includes(role) &&
    !db.users.some((user) => user.id === String(account.id ?? account._id))
  ) {
    const customer = storefrontProfile(db, account);
    if (customer) return customer;
  }
  fail(401, 'Phiên đăng nhập đã hết hạn.');
}
/** Thực hiện chức năng địa chỉ action. */
function addressAction(op, db, userId, body, addressId) {
  const own = db.addresses.filter((item) => item.userId === userId);
  const current = own.find((item) => item.id === addressId);
  if (op === 'listAddresses') return { items: own };
  if (op !== 'createAddress' && !current) fail(404, 'Không tìm thấy địa chỉ.');
  if (op === 'deleteAddress') {
    db.addresses = db.addresses.filter((item) => item !== current);
    const remaining = own.filter((item) => item !== current);
    if (current.isDefault && remaining.length)
      remaining.at(-1).isDefault = true;
    return {
      deleted: true,
      defaultAddressId: remaining.find((item) => item.isDefault)?.id ?? null,
    };
  }
  const data = { ...current, ...body };
  const errors = addressErrors(data, locations);
  const first = Object.keys(errors)[0];
  check(errors[first], first);
  const address = current ?? { id: id(), userId };
  const isDefault =
    op === 'setDefaultAddress' ||
    !own.length ||
    current?.isDefault ||
    body.isDefault === true;
  if (isDefault)
    own.forEach((item) => {
      item.isDefault = false;
    });
  Object.assign(address, {
    recipientName: data.recipientName.trim(),
    phone: normalizePhone(data.phone),
    provinceId: data.provinceId,
    districtId: data.districtId,
    wardId: data.wardId,
    streetAddress: data.streetAddress.trim(),
    type: data.type,
    fullAddress: describeAddress(data),
    isDefault: Boolean(isDefault),
  });
  if (!current) db.addresses.push(address);
  return { address };
}
/** Thực hiện chức năng đơn hàng. */
function order(db, user, body) {
  check(
    (emailError(user.email ?? '') || phoneError(user.phone)) &&
      'Vui lòng bổ sung và xác minh email, số điện thoại trước khi đặt hàng.'
  );
  const address = db.addresses.find(
    (item) => item.id === body.addressId && item.userId === user.id
  );
  if (!address) fail(404, 'Không tìm thấy địa chỉ giao hàng.');
  const cart = getCartItems();
  check(
    (!body.items?.length ||
      body.items.length !== cart.length ||
      !cart.every(
        (line, i) =>
          String(body.items[i].productId) === String(line.productId) &&
          body.items[i].quantity === line.quantity &&
          (!body.items[i].variantId ||
            body.items[i].variantId === line.variantId)
      )) &&
      'Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại.'
  );
  const snapshot = { ...address, fullAddress: describeAddress(address) };
  const result = placeOrder(
    {
      userId: user.id,
      name: address.recipientName,
      email: user.email,
      phone: address.phone,
      address: snapshot.fullAddress,
      note: body.note ?? '',
    },
    { products: applyProductChanges([]), shippingAddressSnapshot: snapshot }
  );
  check(!result.ok && result.error);
  return { orderId: result.order.id, shippingAddressSnapshot: snapshot };
}
/** Thực hiện chức năng tệp dữ liệu. */
function fileData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error('Không thể đọc ảnh. Hãy chọn lại ảnh.'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}
/** Xử lý. */
export async function handle(op, body = {}, token, addressId) {
  let avatarUrl = null;
  if (op === 'uploadAvatar' && body.avatar !== null) {
    check(avatarError(body.avatar), 'avatar');
    avatarUrl = await fileData(body.avatar);
  }
  const db = readDb();
  let result;
  if (op === 'register') result = register(db, body);
  else if (op === 'requestPasswordReset')
    result = requestPasswordReset(db, body.identifier);
  else if (op === 'resetPassword') result = resetPassword(db, body);
  else if (op === 'verifyOtp') {
    const item = verify(db, body, 'register', null);
    const registrationToken = id();
    db.grants[registrationToken] = {
      method: item.method,
      value: item.value,
      expires: Date.now() + 10 * minute,
    };
    result = { registrationToken, expiresIn: 600 };
  } else if (op === 'login') result = login(db, body);
  else if (op === 'listRegisteredProfilesForAdmin') {
    const signedIn = getJSON(SESSION_KEY, null);
    if (!token || signedIn?.token !== token) fail(401, 'Vui lòng đăng nhập.');
    if (
      token !== 'demo-admin-session' ||
      signedIn.user?.role !== 'admin' ||
      normalizeEmail(signedIn.user.email) !== DEMO_ADMIN_CREDENTIALS.email
    ) {
      fail(403, 'Chỉ quản trị viên có quyền xem danh sách khách hàng.');
    }
    return {
      items: db.users.map((user) => {
        const { id, fullName, displayName, avatarUrl, email, phone } =
          profile(user);
        return { id, fullName, displayName, avatarUrl, email, phone };
      }),
    };
  } else {
    const user = authenticatedCustomer(db, token, op);
    requireOpenAccount(user);
    switch (op) {
      case 'getProfile':
        result = profile(user);
        break;
      case 'updateProfile':
        check(nameError(body.fullName ?? user.fullName), 'fullName');
        check(body.displayName && nameError(body.displayName), 'displayName');
        Object.assign(user, {
          fullName: (body.fullName ?? user.fullName).trim(),
          displayName: (body.displayName ?? user.displayName).trim(),
        });
        result = profile(user);
        break;
      case 'uploadAvatar':
        user.avatarUrl = avatarUrl;
        result = { avatarUrl };
        break;
      case 'changeEmail':
      case 'changePhone': {
        const method = op === 'changeEmail' ? 'email' : 'phone';
        result = challenge(db, method, body[method], method, user.id);
        break;
      }
      case 'verifyEmail':
      case 'verifyPhone': {
        const method = op === 'verifyEmail' ? 'email' : 'phone';
        user[method] = verify(db, body, method, user.id).value;
        result = { [method]: user[method] };
        break;
      }
      case 'getLocations':
        return locations;
      case 'listOrders':
        return {
          items: getOrders().filter((item) => item.customer.userId === user.id),
        };
      case 'createOrder':
        return order(db, user, body);
      default:
        result = addressAction(op, db, user.id, body, addressId);
    }
  }
  saveDb(db);
  return result;
}
