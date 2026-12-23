import { getCartItems } from '../../../utils/cartStore';
import { useState } from 'react';
import { addressErrors, emailError, phoneError } from '../../../utils/customerValidation';
import * as api from '../../../apis/customerService';
import { useCustomerProfile, useRequest, useResource } from './useCustomerProfile';

/** Tải. */
async function load() {
  const [addresses, locations] = await Promise.all([api.listAddresses(), api.getLocations()]);
  return { addresses: addresses.items, locations: locations.items };
}
/** Quản lý trạng thái và thao tác danh sách địa chỉ cho component. */
export function useAddresses() {
  const resource = useResource(load);
  const action = useRequest();
  /** Thực hiện xử lý mutate. */
  const mutate = (request, message) => action.run(async () => {
    const result = await request();
    resource.setData(current => {
      const entries = current.addresses;
      let addresses;
      if (result.deleted) addresses = entries.filter(item => item.id !== result.id)
        .map(item => ({ ...item, isDefault: item.id === result.defaultAddressId }));
      else {
        const next = result.address;
        addresses = entries.filter(item => item.id !== next.id)
          .map(item => next.isDefault ? { ...item, isDefault: false } : item);
        const index = entries.findIndex(item => item.id === next.id);
        addresses.splice(index < 0 ? addresses.length : index, 0, next);
      }
      return { ...current, addresses };
    });
    return result;
  }, message);
  return { ...resource, addresses: resource.data?.addresses ?? [], locations: resource.data?.locations ?? [], action,
    save: (data, id) => mutate(() => id ? api.updateAddress(id, data) : api.createAddress(data), 'Đã lưu địa chỉ.'),
    remove: id => mutate(async () => ({ ...await api.deleteAddress(id), id }), 'Đã xóa địa chỉ.'),
    makeDefault: id => mutate(() => api.setDefaultAddress(id), 'Đã đặt địa chỉ mặc định.'),
  };
}

const blank = { recipientName: '', phone: '', provinceId: '', districtId: '', wardId: '', streetAddress: '', type: 'home', isDefault: false };
/** Quản lý trạng thái và thao tác địa chỉ biểu mẫu cho component. */
export function useAddressForm(address, model, onSaved, onClose) {
  const [form, setForm] = useState(() => ({ ...blank, ...address }));
  const [submitted, setSubmitted] = useState(false);
  const issues = submitted ? addressErrors(form, model.locations) : {};
  const province = model.locations.find(item => item.id === form.provinceId);
  const district = province?.districts.find(item => item.id === form.districtId);
  /** Thực hiện chức năng change. */
  function change(key, value) {
    const reset = key === 'provinceId' ? { districtId: '', wardId: '' } : key === 'districtId' ? { wardId: '' } : {};
    setForm(current => ({ ...current, ...reset, [key]: value }));
  }
  /** Gửi. */
  async function submit(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(addressErrors(form, model.locations)).length) return;
    const saved = await model.save(form, address?.id);
    if (saved) { onSaved?.(saved.address); onClose(); }
  }
  return { form, issues, province, district, change, submit };
}

/** Quản lý trạng thái và thao tác checkout cho component. */
export function useCheckout() {
  const profile = useCustomerProfile();
  const book = useAddresses();
  const action = useRequest();
  const [selected, setSelected] = useState('');
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState('');
  const [order, setOrder] = useState(null);
  const address = book.addresses.find(item => item.id === selected) || book.addresses.find(item => item.isDefault);
  const items = getCartItems();
  const missing = emailError(profile.profile?.email || '') || phoneError(profile.profile?.phone);
  /** Gửi. */
  async function submit(e) {
    e.preventDefault();
    const result = await action.run(() => api.createOrder({ addressId: address.id, note,
      items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })) }));
    if (result) setOrder(result);
  }
  return { profile, book, action, adding, setAdding, setSelected, note, setNote, order, address, items, missing, submit };
}
