import useCheckout from './hooks/useCheckout.js';
import { Link, useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiCheck, FiCreditCard, FiShield } from 'react-icons/fi';
import MyHeader from '../Header/Header.jsx';
import MyFooter from '../Footer/Footer.jsx';
import Button from '../Button/Button.jsx';
import styles from './styles.module.scss';
const {
  checkoutTop: checkoutTopClass,
  steps: stepsClass,
  current: currentClass,
  upcoming: upcomingClass,
  page: pageClass,
  success: successClass,
  eyebrow: eyebrowClass,
  empty: emptyClass,
  checkout: checkoutClass,
  billing: billingClass,
  sectionHeading: sectionHeadingClass,
  fields: fieldsClass,
  full: fullClass,
  optional: optionalClass,
  additional: additionalClass,
  summary: summaryClass,
  items: itemsClass,
  item: itemClass,
  imagePlaceholder: imagePlaceholderClass,
  total: totalClass,
  grandTotal: grandTotalClass,
  methods: methodsClass,
  paymentOption: paymentOptionClass,
  sepayDetails: sepayDetailsClass,
  error: errorClass,
  submit: submitClass,
  secure: secureClass,
} = styles;
const formatMoney = (value) =>
  `${(Number(value) || 0).toLocaleString('vi-VN')} ₫`;
export default function CheckoutPage() {
  const navigate = useNavigate();
  const {
    customer,
    paymentMethod,
    setPaymentMethod,
    error,
    setError,
    order,
    items,
    subtotal,
    sepayPayment,
    qrError,
    setQrError,
    qrAttempt,
    retryQr,
    change,
    submit,
  } = useCheckout();
  const transferOrder = order?.paymentMethod === 'sepay';
  const paymentCompleted = transferOrder && order.paymentStatus === 'paid';
  const orderCancelled = order?.status === 'cancelled';
  const waitingForTransfer =
    transferOrder && !paymentCompleted && !orderCancelled;
  const transferDetails = (
    <section
      className={sepayDetailsClass}
      aria-label='Thông tin chuyển khoản SePay'
    >
      {sepayPayment.ready ? (
        <>
          <h3>
            {waitingForTransfer
              ? 'Quét mã để chuyển khoản'
              : 'Mã QR chuyển khoản'}
          </h3>
          {waitingForTransfer && (
            <h3 className={styles.transferHeading}>Chi tiết thanh toán</h3>
          )}
          <img
            key={`${sepayPayment.qrUrl}-${qrAttempt}`}
            className={styles.qrImage}
            src={sepayPayment.qrUrl}
            alt='Mã QR thanh toán SePay'
            width={220}
            height={220}
            referrerPolicy='no-referrer'
            hidden={qrError === sepayPayment.qrUrl}
            onError={() => setQrError(sepayPayment.qrUrl)}
            onLoad={() => setQrError('')}
          />
          {qrError === sepayPayment.qrUrl && (
            <div className={styles.qrError} role='status'>
              <FiAlertCircle aria-hidden='true' />
              <p>
                Không tải được mã QR. Bạn có thể chuyển khoản theo thông tin bên
                dưới.
              </p>
              <Button
                type='button'
                variant='secondary'
                size='compact'
                content='Tải lại mã QR'
                onClick={retryQr}
              />
            </div>
          )}
          <dl className={styles.transferInfo}>
            <div>
              <dt>Ngân hàng</dt>
              <dd>{sepayPayment.bankName}</dd>
            </div>
            <div>
              <dt>Chủ tài khoản</dt>
              <dd>{sepayPayment.accountName}</dd>
            </div>
            <div>
              <dt>Số tài khoản</dt>
              <dd>{sepayPayment.accountNumber}</dd>
            </div>
            <div>
              <dt>Số tiền</dt>
              <dd>{formatMoney(sepayPayment.amount)}</dd>
            </div>
            <div>
              <dt>Nội dung chuyển khoản</dt>
              <dd>{sepayPayment.memo}</dd>
            </div>
            <div className={styles.transferTotal}>
              <dt>Tổng cộng</dt>
              <dd>{formatMoney(sepayPayment.amount)}</dd>
            </div>
          </dl>
        </>
      ) : (
        <p role='status'>
          Chưa có đủ thông tin tài khoản nhận tiền để hiển thị mã QR.
        </p>
      )}
    </section>
  );
  return (
    <>
      <MyHeader transparent={false} />
      <div className={checkoutTopClass}>
        <nav className={stepsClass} aria-label='Tiến trình mua hàng'>
          <Link to='/cart'>
            <span>1</span> Giỏ hàng
          </Link>
          <i aria-hidden='true' />
          <span
            className={order ? styles.completedStep : currentClass}
            aria-current={!order ? 'step' : undefined}
          >
            <span>2</span> Thanh toán
          </span>
          <i aria-hidden='true' />
          <span
            className={order ? currentClass : upcomingClass}
            aria-current={order ? 'step' : undefined}
          >
            <span>3</span> Trạng thái đơn
          </span>
        </nav>
      </div>
      <main className={pageClass}>
        {order ? (
          <section
            className={`${successClass} ${waitingForTransfer ? styles.pendingPayment : ''}`}
            aria-live='polite'
          >
            <span>
              {orderCancelled ? (
                <FiAlertCircle aria-hidden='true' />
              ) : waitingForTransfer ? (
                <FiCreditCard aria-hidden='true' />
              ) : (
                <FiCheck aria-hidden='true' />
              )}
            </span>
            <p className={eyebrowClass}>
              {orderCancelled
                ? 'TRẠNG THÁI ĐƠN HÀNG'
                : paymentCompleted
                  ? 'ĐÃ XÁC NHẬN NHẬN TIỀN'
                  : waitingForTransfer
                    ? 'ĐÃ TẠO ĐƠN HÀNG'
                    : 'ĐẶT HÀNG THÀNH CÔNG'}
            </p>
            <h1>
              {orderCancelled
                ? 'Đơn hàng đã hủy'
                : paymentCompleted
                  ? 'Thanh toán thành công'
                  : waitingForTransfer
                    ? 'Đơn hàng chờ thanh toán'
                    : 'Cảm ơn bạn đã đặt hàng'}
            </h1>
            <p>
              Mã đơn hàng: <strong>{order.id}</strong>
            </p>
            {orderCancelled ? (
              <p>
                {paymentCompleted
                  ? 'Đơn đã hủy sau khi nhận tiền. Vui lòng liên hệ cửa hàng để kiểm tra hoàn tiền.'
                  : 'Đơn hàng này đã hủy. Vui lòng không chuyển khoản cho mã đơn này.'}
              </p>
            ) : paymentCompleted ? (
              <>
                <p>
                  Cửa hàng đã xác nhận nhận đủ tiền. Cảm ơn bạn đã mua sắm tại
                  MÂY Studio.
                </p>
                <dl
                  className={styles.paidReceipt}
                  aria-label='Chi tiết thanh toán thành công'
                >
                  <div>
                    <dt>Phương thức</dt>
                    <dd>Chuyển khoản qua SePay</dd>
                  </div>
                  <div>
                    <dt>Số tiền đã xác nhận</dt>
                    <dd>{formatMoney(order.total)}</dd>
                  </div>
                  {order.paymentConfirmedAt && (
                    <div>
                      <dt>Thời gian xác nhận</dt>
                      <dd>
                        {new Date(order.paymentConfirmedAt).toLocaleString(
                          'vi-VN'
                        )}
                      </dd>
                    </div>
                  )}
                </dl>
              </>
            ) : waitingForTransfer ? (
              <>{transferDetails}</>
            ) : (
              <p>Thanh toán khi nhận hàng (COD)</p>
            )}
            <Button
              type='button'
              variant='secondary'
              content='Tiếp tục mua sắm'
              onClick={() => navigate('/shop')}
            />
          </section>
        ) : !items.length ? (
          <section className={emptyClass}>
            <p>Giỏ hàng đang trống.</p>
            <Link to='/cart'>Quay lại giỏ hàng</Link>
          </section>
        ) : (
          <form className={checkoutClass} onSubmit={submit}>
            <section className={billingClass}>
              <header className={sectionHeadingClass}>
                <span>THÔNG TIN THANH TOÁN</span>
              </header>
              <div className={fieldsClass}>
                <label>
                  Họ và tên đệm *
                  <input
                    name='firstName'
                    autoComplete='given-name'
                    value={customer.firstName}
                    onChange={change}
                    required
                  />
                </label>
                <label>
                  Tên *
                  <input
                    name='lastName'
                    autoComplete='family-name'
                    value={customer.lastName}
                    onChange={change}
                    required
                  />
                </label>
                <label className={fullClass}>
                  Tên công ty{' '}
                  <span className={optionalClass}>(không bắt buộc)</span>
                  <input
                    name='company'
                    value={customer.company}
                    onChange={change}
                  />
                </label>
                <label className={fullClass}>
                  Quốc gia / Khu vực *
                  <select
                    name='country'
                    value={customer.country}
                    onChange={change}
                    required
                  >
                    <option>Việt Nam</option>
                  </select>
                </label>
                <label className={fullClass}>
                  Địa chỉ đường *
                  <input
                    name='address'
                    autoComplete='address-line1'
                    value={customer.address}
                    onChange={change}
                    required
                    placeholder='Số nhà và tên đường'
                  />
                </label>
                <label className={fullClass}>
                  Căn hộ, tầng, phòng{' '}
                  <span className={optionalClass}>(không bắt buộc)</span>
                  <input
                    name='apartment'
                    autoComplete='address-line2'
                    value={customer.apartment}
                    onChange={change}
                  />
                </label>
                <label className={fullClass}>
                  Tỉnh / Thành phố *
                  <input
                    name='city'
                    autoComplete='address-level2'
                    value={customer.city}
                    onChange={change}
                    required
                  />
                </label>
                <label className={fullClass}>
                  Quận / Huyện *
                  <input
                    name='state'
                    autoComplete='address-level1'
                    value={customer.state}
                    onChange={change}
                    required
                  />
                </label>
                <label className={fullClass}>
                  Mã bưu chính
                  <input
                    name='zip'
                    autoComplete='postal-code'
                    value={customer.zip}
                    onChange={change}
                  />
                </label>
                <label className={fullClass}>
                  Email *
                  <input
                    name='email'
                    type='email'
                    autoComplete='email'
                    value={customer.email}
                    onChange={change}
                    required
                  />
                </label>
                <label className={fullClass}>
                  Số điện thoại *
                  <input
                    name='phone'
                    type='tel'
                    autoComplete='tel'
                    value={customer.phone}
                    onChange={change}
                    required
                    pattern='[0-9+() .-]{8,20}'
                  />
                </label>
              </div>
              <section className={additionalClass}>
                <header className={sectionHeadingClass}>
                  <span>THÔNG TIN BỔ SUNG</span>
                </header>
                <label>
                  Ghi chú đơn hàng{' '}
                  <span className={optionalClass}>(không bắt buộc)</span>
                  <textarea
                    name='note'
                    value={customer.note}
                    onChange={change}
                    rows={4}
                    placeholder='Ghi chú về đơn hàng, ví dụ lưu ý khi giao hàng'
                  />
                </label>
              </section>
            </section>

            <aside className={summaryClass}>
              <h2>ĐƠN HÀNG CỦA BẠN</h2>
              <div className={itemsClass}>
                {items.map((item, index) => (
                  <div
                    className={itemClass}
                    key={item.variantId ?? item.id ?? index}
                  >
                    {item.image ? (
                      <img src={item.image} alt='' />
                    ) : (
                      <span className={imagePlaceholderClass} />
                    )}
                    <div>
                      <strong>{item.name}</strong>
                      <small>
                        {item.size ? `Size: ${item.size} · ` : ''}SL:{' '}
                        {item.quantity}
                      </small>
                      <small>
                        Đơn giá: {formatMoney(item.price ?? item.salePrice)}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
              <div className={totalClass}>
                <span>Tạm tính</span>
                <strong>{formatMoney(subtotal)}</strong>
              </div>
              <div className={`${totalClass} ${grandTotalClass}`}>
                <span>Tổng cộng</span>
                <strong>{formatMoney(subtotal)}</strong>
              </div>
              <fieldset className={methodsClass}>
                <legend>Phương thức thanh toán</legend>
                <label className={paymentOptionClass}>
                  <input
                    type='radio'
                    name='paymentMethod'
                    value='sepay'
                    checked={paymentMethod === 'sepay'}
                    onChange={(event) => {
                      setPaymentMethod(event.target.value);
                      setError('');
                    }}
                  />
                  <span>
                    <strong>Chuyển khoản qua SePay</strong>
                    <small>Quét mã QR để chuyển khoản</small>
                  </span>
                </label>
                <label className={paymentOptionClass}>
                  <input
                    type='radio'
                    name='paymentMethod'
                    value='cod'
                    checked={paymentMethod === 'cod'}
                    onChange={(event) => {
                      setPaymentMethod(event.target.value);
                      setError('');
                    }}
                  />
                  <span>
                    <strong>Thanh toán khi nhận hàng</strong>
                    <small>Trả tiền khi nhận đơn</small>
                  </span>
                </label>
              </fieldset>
              {error && (
                <p className={errorClass} role='alert'>
                  {error}
                </p>
              )}
              <Button
                type='submit'
                className={submitClass}
                content={
                  paymentMethod === 'sepay'
                    ? 'ĐẶT ĐƠN CHỜ THANH TOÁN'
                    : 'ĐẶT HÀNG'
                }
              />
              <div className={secureClass}>
                <FiShield aria-hidden='true' />
                <span>
                  Thanh toán an toàn
                  <br />
                  Thông tin của bạn được bảo mật
                </span>
              </div>
            </aside>
          </form>
        )}
      </main>
      <MyFooter />
    </>
  );
}
