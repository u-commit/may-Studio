export function customerContract(service, authenticate) {
  test('nên trả hồ sơ và giữ duy nhất một địa chỉ mặc định khi sửa sổ địa chỉ', async () => {
    await authenticate();
    expect(await service.getProfile()).toEqual(expect.objectContaining({ id: expect.any(String), email: expect.any(String) }));
    const before = await service.listAddresses();
    const base = before.items[0];
    const { address } = await service.createAddress({ ...base, id: undefined, isDefault: false, streetAddress: '25 Nguyễn Huệ' });
    try {
      await service.setDefaultAddress(address.id);
      expect((await service.listAddresses()).items.filter(item => item.isDefault).map(item => item.id)).toEqual([address.id]);
      expect((await service.updateAddress(address.id, { streetAddress: '26 Nguyễn Huệ' })).address.streetAddress).toBe('26 Nguyễn Huệ');
    } finally {
      await service.deleteAddress(address.id);
      const previous = before.items.find(item => item.isDefault);
      if (previous) await service.setDefaultAddress(previous.id);
    }
    await expect(service.updateAddress(address.id, { streetAddress: 'A' })).rejects.toMatchObject({ status: 404, message: expect.any(String) });
  }, 20000);
}
