import { useMemo, useState } from 'react';
/** Quản lý trạng thái và thao tác khách hàng danh sách cho component. */
export default function useCustomerList({ customers }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const visibleCustomers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi');
    return customers.filter((customer) => {
      const localPhone = String(customer.phone || '').replace(/^\+84/, '0');
      const text = [
        customer.name,
        customer.displayName,
        customer.email,
        customer.phone,
        localPhone,
        customer.id,
      ]
        .join(' ')
        .toLocaleLowerCase('vi');
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' ? customer.active : !customer.active);
      return (!query || text.includes(query)) && matchesStatus;
    });
  }, [customers, search, statusFilter]);
  return {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    visibleCustomers,
  };
}
