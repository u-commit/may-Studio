import useCustomerOrders from './hooks/useCustomerOrders.js';
import OrderDeliveryDetails from '@components/OrderDeliveryDetails/OrderDeliveryDetails';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiChevronRight,
  FiCreditCard,
  FiEye,
  FiEyeOff,
  FiShoppingBag,
  FiUser,
} from 'react-icons/fi';
import Header from '../Header/Header';
import Button from '../Button/Button';
import { useAuth } from '../../contexts/useAuth';
import { emailError, maskContact } from '../../utils/customerValidation';
import { useEditableCustomerProfile } from './hooks/useCustomerProfile';
import Modal from './Modal/Modal';
import { ProfileAvatarEditor, ProfileNameForm } from './ProfileTab/ProfileTab';
import VerifyContactModal from './VerifyContactModal/VerifyContactModal';
import './styles.module.scss';
const orderStatusLabels = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  assigned: 'Shipper đã nhận đơn',
  shipping: 'Đang giao',
  done: 'Hoàn tất',
  cancelled: 'Đã hủy',
};
const money = (value) => `${(Number(value) || 0).toLocaleString('vi-VN')} ₫`;
function CustomerOrders({ user }) {
  const { orders, loading, error } = useCustomerOrders({
    user,
  });
  return (
    <section
      className='customer-info__panel'
      aria-labelledby='orders-heading'
      aria-busy={loading}
    >
      <header className='customer-info__heading'>
        <h1 id='orders-heading'>Đơn hàng của tôi</h1>
        <p>Theo dõi trạng thái và thông tin các đơn đã đặt.</p>
      </header>
      {loading && <p role='status'>Đang tải đơn hàng…</p>}
      {error && (
        <p className='customer-info__error' role='alert'>
          {error}
        </p>
      )}
      {!loading && !orders.length && !error && (
        <div className='customer-info__empty'>
          <FiShoppingBag aria-hidden='true' />
          <h2>Bạn chưa có đơn hàng</h2>
          <p>Các đơn hàng đã đặt sẽ xuất hiện tại đây.</p>
          <Link to='/shop'>Khám phá cửa hàng</Link>
        </div>
      )}
      {!!orders.length && (
        <div className='customer-info__orders'>
          {orders.map((order) => (
            <article
              className='customer-info__order'
              key={order.id ?? order._id}
            >
              <div className='customer-info__order-head'>
                <div>
                  <strong>Mã đơn: {order.id ?? order._id}</strong>
                  <small>
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString('vi-VN')
                      : ''}
                  </small>
                </div>
                <span
                  className={`customer-info__status customer-info__status--${order.status ?? 'pending'}`}
                >
                  {orderStatusLabels[order.status] ??
                    order.status ??
                    'Chờ xác nhận'}
                </span>
              </div>
              <div className='customer-info__order-items'>
                {(order.items ?? []).map((item, index) => (
                  <div key={item.variantId ?? item.id ?? index}>
                    {item.image && <img src={item.image} alt='' />}
                    <span>
                      {item.name}{' '}
                      <small>
                        {item.color && `${item.color} · `}
                        {item.size && `${item.size} · `}SL: {item.quantity}
                      </small>
                    </span>
                    <strong>
                      {money(
                        (Number(item.price) || 0) * (Number(item.quantity) || 0)
                      )}
                    </strong>
                  </div>
                ))}
              </div>
              <footer>
                <span>
                  Thanh toán:{' '}
                  {order.paymentMethod === 'sepay'
                    ? 'Chuyển khoản qua SePay'
                    : 'Khi nhận hàng (COD)'}
                </span>
                <strong>Tổng cộng: {money(order.total)}</strong>
              </footer>
              {order.paymentMethod === 'sepay' && (
                <div className='customer-info__payment-state'>
                  <span
                    className={`customer-info__payment-status${order.paymentStatus === 'paid' ? ' customer-info__payment-status--paid' : ''}`}
                  >
                    {order.paymentStatus === 'paid'
                      ? '✓ Thanh toán thành công'
                      : order.status === 'cancelled'
                        ? 'Đơn đã hủy — không chuyển khoản'
                        : 'Chờ xác nhận thanh toán'}
                  </span>
                  <Link
                    to={`/checkout?order=${encodeURIComponent(order.id ?? order._id)}`}
                  >
                    {order.status === 'cancelled'
                      ? 'Xem trạng thái đơn'
                      : order.paymentStatus === 'paid'
                        ? 'Xem xác nhận thanh toán'
                        : 'Xem mã QR thanh toán'}
                  </Link>
                </div>
              )}
              {order.status === 'done' && (
                <div className='customer-info__delivery'>
                  <OrderDeliveryDetails order={order} showTimeline={false} />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
function PaymentMethods() {
  return (
    <section
      className='customer-info__panel'
      aria-labelledby='payments-heading'
    >
      <header className='customer-info__heading'>
        <h1 id='payments-heading'>Phương thức thanh toán</h1>
        <p>Phương thức được cửa hàng hỗ trợ khi bạn đặt hàng.</p>
      </header>
      <article className='customer-info__payment-method'>
        <span>
          <FiCreditCard aria-hidden='true' />
        </span>
        <div>
          <strong>Chuyển khoản ngân hàng qua SePay</strong>
          <p>
            Quét mã QR khi đặt hàng. Cửa hàng xác nhận sau khi kiểm tra khoản
            chuyển tiền.
          </p>
        </div>
        <small>Đang hỗ trợ</small>
      </article>
      <article className='customer-info__payment-method'>
        <span>
          <FiShoppingBag aria-hidden='true' />
        </span>
        <div>
          <strong>Thanh toán khi nhận hàng (COD)</strong>
          <p>
            Thanh toán trực tiếp cho đơn vị giao hàng khi bạn nhận được sản
            phẩm.
          </p>
        </div>
        <small>Đang hỗ trợ</small>
      </article>
      <p className='customer-info__payment-note'>
        Trạng thái thanh toán được cập nhật sau khi cửa hàng đối chiếu khoản
        chuyển tiền. Shop không lưu thông tin thẻ thanh toán.
      </p>
      <Link className='customer-info__shop-link' to='/shop'>
        Tiếp tục mua sắm
      </Link>
    </section>
  );
}
function ContactDetail({ label, method, value, onEdit, disabled }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? FiEyeOff : FiEye;
  const changeLabel = (value ? 'Đổi ' : 'Thêm ') + label.toLowerCase();
  return (
    <div className='customer-info__row'>
      <dt>{label}</dt>
      <dd>
        <span>{visible ? value : maskContact(method, value)}</span>
        {value && (
          <Button
            type='button'
            size='compact'
            className='customer-info__visibility'
            aria-label={(visible ? 'Ẩn ' : 'Hiện ') + label.toLowerCase()}
            onClick={() => setVisible((current) => !current)}
            content={<Icon aria-hidden='true' />}
          />
        )}
        <Button
          type='button'
          size='compact'
          className='customer-info__edit'
          aria-label={changeLabel}
          disabled={disabled}
          onClick={() => onEdit(method)}
          content={value ? 'Đổi' : 'Thêm'}
        />
      </dd>
    </div>
  );
}
function Avatar({ src, decorative = false }) {
  const [failed, setFailed] = useState(null);
  return (
    <span
      className='customer-info__avatar'
      aria-hidden={decorative || undefined}
    >
      {src && failed !== src ? (
        <img
          src={src}
          alt={decorative ? '' : 'Ảnh đại diện'}
          onError={() => setFailed(src)}
        />
      ) : (
        <FiUser
          role={decorative ? undefined : 'img'}
          aria-label={decorative ? undefined : 'Chưa có ảnh đại diện'}
        />
      )}
    </span>
  );
}
function ProfileDetails({ user }) {
  const model = useEditableCustomerProfile(user);
  const source = model.profile || user;
  const username = source.username || '';
  const profile = {
    ...source,
    fullName: source.fullName ?? source.name ?? '',
    displayName: source.displayName ?? (emailError(username) ? username : ''),
  };
  const email = [source.email, username].find(
    (value) => value && !emailError(value)
  );
  const [editing, setEditing] = useState(null);
  const [section, setSection] = useState('profile');
  const editDisabled = model.loading || !!model.error || model.action.busy;
  function openEditor(field) {
    model.action.clearError();
    setEditing(field);
  }
  function closeEditor() {
    setEditing(null);
  }
  return (
    <div className='customer-info__layout'>
      <aside
        className='customer-info__sidebar'
        aria-label='Tài khoản khách hàng'
      >
        <div className='customer-info__summary'>
          <Avatar src={profile.avatarUrl} decorative />
          <div>
            <small>Tài khoản của tôi</small>
            <strong>
              {profile.displayName || profile.fullName || 'Khách hàng'}
            </strong>
          </div>
        </div>
        <nav aria-label='Quản lý tài khoản'>
          <button
            type='button'
            aria-current={section === 'profile' ? 'page' : undefined}
            onClick={() => setSection('profile')}
          >
            <FiUser aria-hidden='true' /> Hồ sơ
          </button>
          <button
            type='button'
            aria-current={section === 'orders' ? 'page' : undefined}
            onClick={() => setSection('orders')}
          >
            <FiShoppingBag aria-hidden='true' /> Đơn hàng
          </button>
          <button
            type='button'
            aria-current={section === 'payments' ? 'page' : undefined}
            onClick={() => setSection('payments')}
          >
            <FiCreditCard aria-hidden='true' /> Phương thức thanh toán
          </button>
        </nav>
      </aside>

      {section === 'orders' ? (
        <CustomerOrders user={user} />
      ) : section === 'payments' ? (
        <PaymentMethods />
      ) : (
        <section
          id='ho-so'
          className='customer-info__sheet'
          aria-labelledby='personal-heading'
          aria-busy={model.loading}
        >
          <header className='customer-info__heading'>
            <h1 id='personal-heading'>Hồ sơ của tôi</h1>
            <p>Quản lý thông tin cá nhân và thông tin liên hệ của bạn.</p>
          </header>
          {model.error && (
            <p role='alert' className='customer-info__error'>
              {model.error}{' '}
              <button
                type='button'
                className='customer-info__edit'
                onClick={model.retry}
              >
                Thử lại
              </button>
            </p>
          )}
          {model.loading && <p role='status'>Đang tải hồ sơ…</p>}
          <div className='customer-info__content'>
            <ProfileNameForm
              key={JSON.stringify([profile.fullName, profile.displayName])}
              model={{
                ...model,
                profile,
              }}
              disabled={editDisabled}
              inline
            >
              <dl
                className='customer-info__contacts'
                aria-label='Thông tin liên hệ'
              >
                <ContactDetail
                  method='email'
                  label='Email'
                  value={email}
                  onEdit={openEditor}
                  disabled={editDisabled}
                />
                <ContactDetail
                  method='phone'
                  label='Số điện thoại'
                  value={profile.phone || profile.phoneNumber}
                  onEdit={openEditor}
                  disabled={editDisabled}
                />
              </dl>
            </ProfileNameForm>
            <aside className='customer-info__photo' aria-label='Ảnh hồ sơ'>
              <Avatar src={profile.avatarUrl} />
              <Button
                type='button'
                size='compact'
                className='customer-info__photo-button'
                disabled={editDisabled}
                onClick={() => openEditor('avatar')}
                content='Đổi ảnh đại diện'
              />
              <small>JPG hoặc PNG, tối đa 1&nbsp;MB</small>
            </aside>
          </div>
        </section>
      )}
      {editing === 'avatar' && (
        <Modal
          title='Ảnh đại diện'
          busy={model.action.busy}
          onClose={closeEditor}
        >
          <ProfileAvatarEditor model={model} onClose={closeEditor} />
        </Modal>
      )}
      {(editing === 'email' || editing === 'phone') && (
        <VerifyContactModal
          method={editing}
          model={model}
          onClose={closeEditor}
        />
      )}
    </div>
  );
}
export default function CustomerProfile() {
  const { session, user } = useAuth();
  return (
    <>
      <Header transparent={false} />
      <main className='customer-info'>
        <nav className='customer-info__path' aria-label='Đường dẫn trang'>
          <Link to='/'>Trang chủ</Link>
          <FiChevronRight aria-hidden='true' />
          <span aria-current='page'>Tài khoản</span>
        </nav>
        {user && (
          <ProfileDetails
            key={
              session?.token ||
              user.id ||
              user._id ||
              user.username ||
              user.email
            }
            user={user}
          />
        )}
      </main>
    </>
  );
}
