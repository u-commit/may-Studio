export const CUSTOMER_STORAGE_KEY = 'may-studio-admin-customers';
export const CUSTOMERS_UPDATED_EVENT = 'may-studio:customers-updated';

function readCustomers() {
  try {
    const customers = getJSON(CUSTOMER_STORAGE_KEY, []);
    return Array.isArray(customers) ? customers : [];
  } catch {
    return [];
  }
}

export function addRegisteredCustomer(account) {
  const email = String(account?.email ?? '').trim().toLowerCase();
  if (!email) return;

  const customers = readCustomers();
  const existing = customers.find((customer) => customer.email?.toLowerCase() === email);
  const status = String(account.status ?? '').toLowerCase();
  const active = account.active ?? account.isActive ?? (
    status ? !['closed', 'inactive', 'disabled', 'blocked'].includes(status) : existing?.active ?? true
  );
  const customer = {
    id: String(account.id ?? account._id ?? account.customerId ?? existing?.id ?? `KH-${Date.now()}`),
    name: String(account.name ?? account.fullName ?? account.username ?? existing?.name ?? email),
    email,
    phone: String(account.phone ?? account.phoneNumber ?? existing?.phone ?? ''),
    active: Boolean(active),
  };

  const nextCustomers = [customer, ...customers.filter((item) => item.email?.toLowerCase() !== email)];
  if (!setJSON(CUSTOMER_STORAGE_KEY, nextCustomers)) return false;
  window.dispatchEvent(new Event(CUSTOMERS_UPDATED_EVENT));
}
import { getJSON, setJSON } from './storage.js';
