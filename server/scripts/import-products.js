import sql from 'mssql';
import { transaction } from '../src/db.js';
import { readSql, run } from './cli.js';
import { loadProducts } from './products.js';

await run(async () => {
  const products = await loadProducts();
  const variants = products.flatMap(product => product.variants);
  console.log('Nguồn có %d sản phẩm, %d biến thể. Giá nhân 1.000, %d biến thể có tồn kho bằng 0.',
    products.length, variants.length, variants.filter(v => v.stock === 0).length);
  if (process.argv.includes('--preview')) return;
  const query = await readSql('import-products.sql');
  const { recordset } = await transaction(tx => tx.request()
    .input('san_pham', sql.NVarChar(sql.MAX), JSON.stringify(products))
    .query(query), sql.ISOLATION_LEVEL.SERIALIZABLE);
  console.log('Đã thêm %d sản phẩm, %d biến thể.', recordset[0].so_san_pham, recordset[0].so_bien_the);
});
