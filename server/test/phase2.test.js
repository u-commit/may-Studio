import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { mapProducts, sampleProducts } from '../scripts/products.js';
import { asVnd } from '../src/db.js';

test('Health có thể phục hồi sau lỗi DB, không công khai lỗi và chỉ cấp CORS cho nguồn đã cho phép', async t => {
  let online = false;
  const server = createApp(async () => {
    if (!online) throw new Error('private-database-detail');
    return true;
  }).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/api/v1/health';
  const failed = await fetch(url, { headers: { Origin: 'https://example.test' } });
  assert.equal(failed.status, 503);
  assert.equal(failed.headers.get('access-control-allow-origin'), null);
  const body = await failed.json();
  assert.equal(body.error.message, body.message);
  assert.doesNotMatch(JSON.stringify(body), /private-database-detail|stack/i);
  online = true;
  const ok = await fetch(url, { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.equal((await ok.json()).database, 'connected');
});

test('Giữ riêng sản phẩm trùng tên, quy đổi VND và không tự tăng kho cho size dạng chuỗi', () => {
  const contents = [
    { _id: 'a', name: 'Trùng', type: '2', price: 99.99, size: [{ name: 'S', amount: '1000' }] },
    { _id: 'b', name: 'Trùng', price: 435, size: ['size1', 'size2'] },
  ];
  const [a, b] = mapProducts({ contents, total: 2 });
  assert.deepEqual([a.id, a.category, a.variants[0].price, a.variants[0].stock], ['a', '2', 99990, 1000]);
  assert.deepEqual([b.id, b.variants[0].price, b.variants[1].stock], ['b', 435000, 0]);
  assert.deepEqual(mapProducts({ contents: [contents[1]] })[0].variants, b.variants);
  assert.throws(() => mapProducts({ contents, total: 3 }));
  assert.throws(() => mapProducts([{ ...contents[0], size: [{ name: 'S', amount: '-1' }] }]));
  assert.equal(asVnd('888990'), 888990);
  assert.throws(() => asVnd('9007199254740993'));
});

test('Nguồn dự phòng đủ ba sản phẩm với giá và kho khả dụng', () => {
  const items = mapProducts(sampleProducts());
  assert.deepEqual(items.map(p => p.id), ['SP-001', 'SP-002', 'SP-003']);
  assert.ok(items.every(p => p.variants.some(v => v.price > 0 && v.stock > 0)));
});
