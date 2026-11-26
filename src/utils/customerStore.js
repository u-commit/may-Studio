import { getJSON, setJSON } from './storage.js';
import { normalizeEmail, normalizePhone, phoneError } from './customerValidation.js';

export const CUSTOMER_STORAGE_KEY = 'may-studio-admin-customers';
export const CUSTOMERS_UPDATED_EVENT = 'may-studio:customers-updated';

export function getRegisteredCustomers() {
  const rows = getJSON(CUSTOMER_STORAGE_KEY, []);
  return Array.isArray(rows) ? rows.filter(row => row && row.id != null) : [];
}

export function removeDuplicateCustomers() {
  const rows = getRegisteredCustomers();
  const unique = [];
  let changed = false;
  for (const row of rows) {
    const email = normalizeEmail(row.email);
    const phone = String(row.phone || '').trim() && normalizePhone(row.phone);
    const duplicate = unique.find(item =>
      (email && normalizeEmail(item.email) === email) ||
      (phone && item.phone && normalizePhone(item.phone) === phone)
    );
    if (!duplicate) {
      unique.push(row);
      continue;
    }
    changed = true;
    const keep = (row.name && !row.name.includes('@') ? row : duplicate);
    const other = keep === row ? duplicate : row;
    Object.assign(keep, {
      name: keep.name && !keep.name.includes('@') ? keep.name : other.name,
      displayName: keep.displayName || other.displayName,
      avatarUrl: keep.avatarUrl || other.avatarUrl || null,
      email: keep.email || other.email,
      phone: keep.phone || other.phone,
      active: keep.active === false || other.active === false ? false : true,
    });
    if (keep === row) unique[unique.indexOf(duplicate)] = row;
  }
  return !changed || writeCustomers(unique);
}

function accountId(account) {
  return String(account?.id ?? account?._id ?? account?.customerId ?? '').trim();
}

function loginKey(account) {
  const value = String(account?.username || account?.email || account?.phone || account?.phoneNumber || '').trim();
  return !phoneError(value) ? normalizePhone(value) : value.toLowerCase();
}

function findCustomer(rows, account) {
  const id = accountId(account);
  if (id) {
    const sameId = rows.find(row => String(row.id) === id);
    if (sameId) return sameId;
  }

  const login = loginKey(account);
  if (!login) return undefined;
  return rows.find(row => {
    // Old registrations without a server ID used KH-<timestamp> as their table key.
    const provisional = row.provisionalId ?? /^KH-\d{13}$/.test(row.id);
    return (!id || provisional) && (row.login || loginKey(row)) === login;
  });
}

function writeCustomers(rows) {
  if (!setJSON(CUSTOMER_STORAGE_KEY, rows)) return false;
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CUSTOMERS_UPDATED_EVENT));
  return true;
}

function directoryEntry(account, existing, previousAccount) {
  if (!account || String(account.role ?? account.roleName).toLowerCase() === 'admin') return null;
  const id = accountId(account);
  const login = existing?.login || loginKey(previousAccount) || loginKey(existing) || loginKey(account);
  if (!id && !login) return null;

  const email = normalizeEmail(account.email ?? existing?.email);
  const rawPhone = String(account.phone ?? account.phoneNumber ?? existing?.phone ?? '').trim();
  const phone = rawPhone && !phoneError(rawPhone) ? normalizePhone(rawPhone) : rawPhone;
  const initiallyActive = account.active ?? account.isActive ??
    !['closed', 'inactive', 'disabled', 'blocked'].includes(String(account.status).toLowerCase());
  return {
    id: id || existing?.id || 'KH-login:' + login,
    provisionalId: id ? false : existing?.provisionalId ?? true,
    login,
    name: String(account.fullName || account.name || account.displayName || existing?.name || email || phone || login),
    displayName: String(account.displayName ?? existing?.displayName ?? ''),
    avatarUrl: Object.hasOwn(account, 'avatarUrl') ? account.avatarUrl : existing?.avatarUrl ?? null,
    email,
    phone,
    active: existing?.active ?? Boolean(initiallyActive),
  };
}

export function addRegisteredCustomer(account, previousAccount) {
  const rows = getRegisteredCustomers();
  const existing = findCustomer(rows, previousAccount) || findCustomer(rows, account);
  const customer = directoryEntry(account, existing, previousAccount);
  if (!customer) return false;
  if (!existing) return writeCustomers([customer, ...rows]);
  if (Object.keys(customer).every(key => customer[key] === existing[key])) return true;
  return writeCustomers(rows.map(row => row === existing ? customer : row));
}

export function importMissingCustomers(accounts) {
  const rows = getRegisteredCustomers();
  let changed = false;
  for (const account of accounts) {
    const existing = findCustomer(rows, account);
    const customer = existing
      ? Object.hasOwn(account, 'avatarUrl') ? { ...existing, avatarUrl: account.avatarUrl } : existing
      : directoryEntry(account);
    if (customer) {
      if (!existing) {
        rows.push(customer);
        changed = true;
      } else if (Object.keys(customer).some(key => customer[key] !== existing[key])) {
        rows[rows.indexOf(existing)] = customer;
        changed = true;
      }
    }
  }
  return !changed || writeCustomers(rows);
}

export function isCustomerClosed(account) {
  if (String(account?.role ?? account?.roleName).toLowerCase() === 'admin') return false;
  return findCustomer(getRegisteredCustomers(), account)?.active === false;
}

export function setCustomerActive(id, active) {
  const rows = getRegisteredCustomers();
  if (!rows.some(row => String(row.id) === String(id))) return false;
  return writeCustomers(rows.map(row => String(row.id) === String(id) ? { ...row, active } : row));
}

export function subscribeCustomers(listener) {
  function onStorage(event) {
    if (!event.key || event.key === CUSTOMER_STORAGE_KEY) listener();
  }
  window.addEventListener(CUSTOMERS_UPDATED_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CUSTOMERS_UPDATED_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}
