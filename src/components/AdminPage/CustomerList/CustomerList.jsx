import useCustomerList from '../hooks/useCustomerList.js';
import { FiSearch, FiSlash, FiUnlock } from 'react-icons/fi';
import Button from '@components/Button/Button.jsx';
import InputCommon from '@components/InputCommon/InputCommon';
import styles from './styles.module.scss';
function CustomerList({ customers, onToggle }) {
  const { search, setSearch, statusFilter, setStatusFilter, visibleCustomers } =
    useCustomerList({
      customers,
    });
  const {
    customerList,
    cardHeading,
    toolbar,
    searchField,
    searchInput,
    filterField,
    filterSelect,
    tableScroll,
    table,
    status,
    statusActive,
    statusInactive,
    accountButton,
    customerIdentity,
    customerAvatar,
    emptyState,
  } = styles;
  return (
    <section className={customerList}>
      <div className={cardHeading}>
        <div>
          <h2>Tài khoản khách hàng</h2>
          <p>Tìm kiếm và quản lý trạng thái tài khoản.</p>
        </div>
      </div>

      <div className={toolbar}>
        <InputCommon
          id='customer-search'
          className={searchField}
          inputClassName={searchInput}
          label='Tìm khách hàng'
          compact
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder='Tên, email hoặc số điện thoại'
        />
        <label className={filterField}>
          <span>Trạng thái</span>
          <select
            className={filterSelect}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label='Lọc trạng thái'
          >
            <option value='all'>Tất cả trạng thái</option>
            <option value='active'>Đang hoạt động</option>
            <option value='closed'>Đã đóng</option>
          </select>
        </label>
      </div>

      <div className={tableScroll}>
        <table className={table}>
          <thead>
            <tr>
              <th>KHÁCH HÀNG</th>
              <th>SỐ ĐIỆN THOẠI</th>
              <th>TRẠNG THÁI</th>
              <th>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            {visibleCustomers.map((customer) => (
              <tr key={customer.id}>
                <td>
                  <div className={customerIdentity}>
                    <span className={customerAvatar}>
                      {customer.avatarUrl ? (
                        <img src={customer.avatarUrl} alt='' />
                      ) : (
                        <span aria-hidden='true'>
                          {customer.name
                            ?.trim()
                            .charAt(0)
                            ?.toLocaleUpperCase('vi') || '?'}
                        </span>
                      )}
                    </span>
                    <div>
                      <strong>{customer.name}</strong>
                      {customer.displayName &&
                        customer.displayName !== customer.name && (
                          <small>{customer.displayName}</small>
                        )}
                      {customer.email && <small>{customer.email}</small>}
                    </div>
                  </div>
                </td>
                <td>{customer.phone || 'Chưa thêm'}</td>
                <td>
                  <span
                    className={`${status} ${customer.active ? statusActive : statusInactive}`}
                  >
                    {customer.active ? 'Đang hoạt động' : 'Đã đóng'}
                  </span>
                </td>
                <td>
                  <Button
                    className={accountButton}
                    type='button'
                    isPrimary={false}
                    onClick={() => onToggle(customer.id)}
                    content={
                      customer.active ? (
                        <>
                          <FiSlash aria-hidden='true' /> Đóng tài khoản
                        </>
                      ) : (
                        <>
                          <FiUnlock aria-hidden='true' /> Mở lại
                        </>
                      )
                    }
                  />
                </td>
              </tr>
            ))}
            {visibleCustomers.length === 0 && (
              <tr>
                <td className={emptyState} colSpan={4}>
                  <FiSearch aria-hidden='true' />
                  <span>Không tìm thấy tài khoản.</span>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
export default CustomerList;
