import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { listRegisteredProfilesForAdmin } from '../../../apis/customerService';
import { getRegisteredCustomers, importMissingCustomers, removeDuplicateCustomers, setCustomerActive, subscribeCustomers } from '../../../utils/customerStore';

/** Quản lý trạng thái và thao tác quản trị viên danh sách khách hàng cho component. */
export default function useAdminCustomers() {
  const [customers, setCustomers] = useState(getRegisteredCustomers);

  useEffect(() => {
    let mounted = true;
    removeDuplicateCustomers();
    /** Thực hiện xử lý reload. */
    const reload = () => setCustomers(getRegisteredCustomers());
    const unsubscribe = subscribeCustomers(reload);
    reload();
    /** Nhập registrations. */
    async function importRegistrations() {
      try {
        const profiles = await listRegisteredProfilesForAdmin();
        if (mounted && !importMissingCustomers(profiles)) toast.error('Không thể lưu danh sách tài khoản.');
      } catch (error) {
        if (mounted) toast.error(error.message);
      }
    }
    importRegistrations();
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  /**
   * Đóng hoặc mở tài khoản khách hàng; yêu cầu xác nhận trước khi đóng và báo lỗi nếu không lưu được.
   */
  function toggleCustomer(id) {
    const row = getRegisteredCustomers().find(customer => customer.id === id);
    if (!row || (row.active && !window.confirm('Đóng tài khoản của ' + row.name + '?'))) return;
    if (!setCustomerActive(id, !row.active)) {
      window.alert('Không thể lưu trạng thái tài khoản. Vui lòng thử lại.');
    }
  }

  return { customers, toggleCustomer };
}
