import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { getJSON, setJSON } from '../storage';
import { CART_STORAGE_KEY } from '../cartStore';
import {
  cancelOrder,
  getOrders,
  ORDER_EVENT,
  ORDER_STORAGE_KEY,
  placeOrder,
  updateOrderStatus,
  acceptOrderByShipper,
  startDelivery,
  completeDelivery,
} from '../orderStore';
import { PRODUCT_VARIANTS_STORAGE_KEY } from '@/apis/productVariantsService';

const customer = { name: 'Mai', phone: '0912345678', address: 'Hà Nội' };
const statuses = [
  'pending',
  'confirmed',
  'assigned',
  'shipping',
  'done',
  'cancelled',
];
const validTransitions = {
  pending: 'confirmed',
};

beforeEach(() => {
  setJSON(PRODUCT_VARIANTS_STORAGE_KEY, [
    {
      id: 'v1',
      productId: 'p1',
      color: 'Đen',
      size: 'S',
      isActive: true,
      price: 100000,
      stock: 5,
    },
    {
      id: 'v2',
      productId: 'p2',
      color: 'Trắng',
      size: 'M',
      isActive: true,
      price: 200000,
      stock: 8,
    },
  ]);
  setJSON(CART_STORAGE_KEY, [
    { id: 'v1', variantId: 'v1', name: 'Áo', quantity: 2 },
    { id: 'v2', variantId: 'v2', name: 'Váy', quantity: 3 },
  ]);
  expect(placeOrder(customer, { createId: () => 'DH-TEST' }).ok).toBe(true);
});

describe('chuyển trạng thái đơn hàng', () => {
  test('đi hết luồng xác nhận, giao hàng, hoàn tất và phát dữ liệu mới', () => {
    const listener = jest.fn();
    window.addEventListener(ORDER_EVENT, listener);
    try {
      const actions = [
        () => updateOrderStatus('DH-TEST', 'confirmed'),
        () => acceptOrderByShipper('DH-TEST', { id: 'SP-0217', name: 'Nam' }),
        () => startDelivery('DH-TEST', 'SP-0217'),
        () =>
          completeDelivery('DH-TEST', 'SP-0217', {
            image: 'data:image/png;base64,aGVsbG8=',
          }),
      ];
      for (const [index, status] of [
        'confirmed',
        'assigned',
        'shipping',
        'done',
      ].entries()) {
        const result = actions[index]();
        expect(result).toMatchObject({ ok: true, order: { status } });
        expect(getOrders()[0].status).toBe(status);
        expect(listener.mock.lastCall[0].detail[0].status).toBe(status);
      }
      expect(listener).toHaveBeenCalledTimes(4);
      expect(
        getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []).map((item) => item.stock)
      ).toEqual([3, 5]);
    } finally {
      window.removeEventListener(ORDER_EVENT, listener);
    }
  });

  test.each(
    statuses.flatMap((from) =>
      statuses
        .filter((to) => to !== validTransitions[from])
        .map((to) => [from, to])
    )
  )('từ chối %s -> %s và giữ nguyên dữ liệu', (from, to) => {
    setJSON(ORDER_STORAGE_KEY, [{ ...getOrders()[0], status: from }]);
    const before = getOrders();
    expect(updateOrderStatus('DH-TEST', to).ok).toBe(false);
    expect(getOrders()).toEqual(before);
    expect(
      getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []).map((item) => item.stock)
    ).toEqual([3, 5]);
  });

  test('từ chối mã đơn và trạng thái không tồn tại', () => {
    expect(updateOrderStatus('không-có', 'confirmed').ok).toBe(false);
    expect(updateOrderStatus('DH-TEST', 'unknown').ok).toBe(false);
    expect(getOrders()[0].status).toBe('pending');
  });

  test('báo lỗi khi không lưu được trạng thái', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Hết dung lượng');
    });
    expect(updateOrderStatus('DH-TEST', 'confirmed').ok).toBe(false);
    expect(getOrders()[0].status).toBe('pending');
  });
});

describe('hủy đơn và hoàn tồn kho', () => {
  test.each(['pending', 'confirmed', 'assigned', 'shipping'])(
    'hoàn đúng tồn kho một lần khi hủy đơn %s',
    (status) => {
      setJSON(ORDER_STORAGE_KEY, [{ ...getOrders()[0], status }]);
      expect(cancelOrder('DH-TEST')).toMatchObject({
        ok: true,
        order: { status: 'cancelled' },
      });
      expect(getOrders()[0].status).toBe('cancelled');
      expect(
        getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []).map((item) => item.stock)
      ).toEqual([5, 8]);
      expect(cancelOrder('DH-TEST').ok).toBe(false);
      expect(
        getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []).map((item) => item.stock)
      ).toEqual([5, 8]);
    }
  );

  test('không hủy được đơn hoàn tất hoặc không tồn tại', () => {
    setJSON(ORDER_STORAGE_KEY, [{ ...getOrders()[0], status: 'done' }]);
    expect(cancelOrder('DH-TEST').ok).toBe(false);
    expect(cancelOrder('không-có').ok).toBe(false);
    expect(
      getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []).map((item) => item.stock)
    ).toEqual([3, 5]);
  });

  test('giữ nguyên đơn và kho nếu biến thể đã bị xóa', () => {
    setJSON(
      PRODUCT_VARIANTS_STORAGE_KEY,
      getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []).slice(0, 1)
    );
    expect(cancelOrder('DH-TEST').ok).toBe(false);
    expect(getOrders()[0].status).toBe('pending');
    expect(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])[0].stock).toBe(3);
  });

  test('khôi phục kho nếu không thể lưu trạng thái hủy', () => {
    const original = Storage.prototype.setItem;
    jest
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(function (key, value) {
        if (key === ORDER_STORAGE_KEY) throw new Error('Hết dung lượng');
        return original.call(this, key, value);
      });
    expect(cancelOrder('DH-TEST').ok).toBe(false);
    expect(getOrders()[0].status).toBe('pending');
    expect(
      getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []).map((item) => item.stock)
    ).toEqual([3, 5]);
  });
});

describe('xác nhận nhận tiền SePay thủ công', () => {
  beforeEach(() => {
    setJSON(ORDER_STORAGE_KEY, [
      { ...getOrders()[0], paymentMethod: 'sepay', paymentStatus: 'pending' },
    ]);
  });

  test('tạo đơn SePay luôn chờ xác nhận tiền', () => {
    setJSON(CART_STORAGE_KEY, [
      { id: 'v1', variantId: 'v1', name: 'Áo', quantity: 1 },
    ]);
    expect(
      placeOrder(
        { ...customer, paymentMethod: 'sepay' },
        { createId: () => 'DH-SEPAY' }
      )
    ).toMatchObject({
      ok: true,
      order: { paymentStatus: 'pending', status: 'pending' },
    });
  });

  test('chỉ chuyển sang đã nhận tiền khi có xác nhận rõ ràng của admin', () => {
    expect(updateOrderStatus('DH-TEST', 'confirmed').ok).toBe(false);
    expect(getOrders()[0]).toMatchObject({
      status: 'pending',
      paymentStatus: 'pending',
    });
    const inventory = getJSON(PRODUCT_VARIANTS_STORAGE_KEY, []);
    const result = updateOrderStatus('DH-TEST', 'confirmed', {
      paymentReceived: true,
    });
    expect(result).toMatchObject({
      ok: true,
      order: {
        status: 'confirmed',
        paymentStatus: 'paid',
        paymentConfirmationMethod: 'manual',
      },
    });
    expect(result.order.paymentConfirmedAt).toEqual(expect.any(String));
    expect(getJSON(PRODUCT_VARIANTS_STORAGE_KEY, [])).toEqual(inventory);
    expect(
      updateOrderStatus('DH-TEST', 'confirmed', { paymentReceived: true }).ok
    ).toBe(false);
    expect(
      acceptOrderByShipper('DH-TEST', { id: 'SP-0217', name: 'Nam' }).ok
    ).toBe(true);
    expect(startDelivery('DH-TEST', 'SP-0217').ok).toBe(true);
    expect(getOrders()[0].paymentStatus).toBe('paid');
  });

  test('không xác nhận tiền cho đơn COD hoặc đơn đã hủy', () => {
    setJSON(ORDER_STORAGE_KEY, [{ ...getOrders()[0], paymentMethod: 'cod' }]);
    expect(
      updateOrderStatus('DH-TEST', 'confirmed', { paymentReceived: true }).ok
    ).toBe(false);
    setJSON(ORDER_STORAGE_KEY, [{ ...getOrders()[0], paymentMethod: 'sepay' }]);
    expect(cancelOrder('DH-TEST').ok).toBe(true);
    expect(
      updateOrderStatus('DH-TEST', 'confirmed', { paymentReceived: true }).ok
    ).toBe(false);
    expect(getOrders()[0].paymentStatus).toBe('pending');
  });

  test('lỗi lưu dữ liệu không làm đơn thành đã thanh toán', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Hết dung lượng');
    });
    expect(
      updateOrderStatus('DH-TEST', 'confirmed', { paymentReceived: true }).ok
    ).toBe(false);
    expect(getOrders()[0]).toMatchObject({
      status: 'pending',
      paymentStatus: 'pending',
    });
  });

  test('hủy đơn đã nhận tiền chỉ hoàn kho, không giả lập hoàn tiền', () => {
    expect(
      updateOrderStatus('DH-TEST', 'confirmed', { paymentReceived: true }).ok
    ).toBe(true);
    expect(cancelOrder('DH-TEST')).toMatchObject({
      ok: true,
      order: { status: 'cancelled', paymentStatus: 'paid' },
    });
  });
});
