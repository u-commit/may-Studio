import { readFile } from 'node:fs/promises';
import { closePool } from '../src/db.js';

/** Đọc câu lệnh SQL. */
export const readSql = name => readFile(new URL('../database/' + name, import.meta.url), 'utf8');

const messages = {
  DB_CONFIG: 'Điền DB_PASSWORD trong server/.env và dùng login của ứng dụng.',
  ELOGIN: 'Kiểm tra login, mật khẩu, Mixed Mode và quyền truy cập MayStudio.',
  ESOCKET: 'Kiểm tra TCP/IP, cổng 14330 và khởi động lại SQL Server (SQLEXPRESS).',
  ETIMEOUT: 'Hết thời gian chờ SQL Server. Kiểm tra kết nối và cổng.',
  EREQUEST: 'Kiểm tra schema, dữ liệu và quyền ghi trong MayStudio.',
};

/** Thực hiện chức năng run. */
export async function run(work) {
  try {
    await work();
  } catch (error) {
    console.error(error.code || 'ERROR', error.number ?? '', messages[error.code] || 'Không hoàn thành thao tác.');
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}
