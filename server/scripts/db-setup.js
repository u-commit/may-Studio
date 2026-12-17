import bcrypt from 'bcrypt';
import sql from 'mssql';
import { locations } from '../../src/apis/mock/mockLocations.js';
import { transaction } from '../src/db.js';
import { readSql, run } from './cli.js';

const args = process.argv.slice(2);
const provinces = locations.map(({ id, name }) => ({ id, name }));
const districts = locations.flatMap(p => p.districts.map(({ id, name }) => ({ id, name, provinceId: p.id })));
const wards = locations.flatMap(p => p.districts.flatMap(d => d.wards.map(w => ({ ...w, districtId: d.id }))));
const reset = args.includes('--reset');
if (args.length && !(reset && args.length === 2 && args.includes('--confirm'))) {
  console.error('Chưa xóa gì. Chỉ reset khi dùng npm run db:reset -- --confirm');
  process.exitCode = 1;
} else {
  await run(async () => {
    const [seedSql, resetSql, adminHash, shipperHash, demoHash] = await Promise.all([
      readSql('02_seed.sql'), reset && readSql('reset.sql'),
      bcrypt.hash('123456', 12), bcrypt.hash('123456', 12), bcrypt.hash('Demo1234', 12),
    ]);
    await transaction(async tx => {
      if (reset) await tx.request().query(resetSql);
      await tx.request()
        .input('dia_gioi', sql.NVarChar(sql.MAX), JSON.stringify({ provinces, districts, wards }))
        .input('mat_khau_quan_tri_bam', sql.NVarChar(100), adminHash)
        .input('mat_khau_giao_hang_bam', sql.NVarChar(100), shipperHash)
        .input('mat_khau_mau_bam', sql.NVarChar(100), demoHash)
        .query(seedSql);
    }, sql.ISOLATION_LEVEL.SERIALIZABLE);
    console.log('Đã hoàn tất seed MayStudio. Chạy npm run db:import-products để nhập sản phẩm.');
  });
}
