import sql from 'mssql';
import { config } from './config.js';

let connecting;
/** Lấy kết nối SQL. */
export function getPool() {
  if (!config.db.password || config.db.user.trim().toLowerCase() === 'sa') {
    throw Object.assign(new Error('Kiểm tra DB_USER và DB_PASSWORD trong server/.env.'), { code: 'DB_CONFIG' });
  }
  if (!connecting) {
    const pool = new sql.ConnectionPool(config.db);
    pool.on('error', () => console.error('Lỗi kết nối SQL Server.'));
    connecting = pool.connect().catch(error => {
      connecting = undefined;
      throw error;
    });
  }
  return connecting;
}

/** Đóng kết nối SQL. */
export async function closePool() {
  const pending = connecting;
  connecting = undefined;
  if (pending) await (await pending).close();
}

/** Thực hiện giao dịch. */
export async function transaction(work, isolation = sql.ISOLATION_LEVEL.READ_COMMITTED) {
  const tx = new sql.Transaction(await getPool());
  let rolledBack = false;
  tx.on('rollback', () => { rolledBack = true; });
  await tx.begin(isolation);
  try {
    const result = await work(tx);
    await tx.commit();
    return result;
  } catch (error) {
    if (!rolledBack) await tx.rollback().catch(() => {});
    throw error;
  }
}

/** Thực hiện chức năng as vnd. */
export function asVnd(value) {
  const amount = Number(value);
  if (value == null || value === '' || !Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError('Số tiền VND không hợp lệ.');
  }
  return amount;
}

/** Kiểm tra kết nối. */
export async function ping() {
  const pool = await getPool();
  const { recordset } = await pool.request().query('SELECT 1 AS ok');
  return recordset[0]?.ok === 1;
}
