import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

const { DB_PASSWORD: password = '', DB_PROVISION_SERVER: server = 'lpc:localhost' } = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8'));
if (/[\r\n\0]|\$\(/.test(password)) {
  throw new Error('Mật khẩu SQLCMD phải nằm trên một dòng và không chứa ký hiệu mở biến SQLCMD.');
}
const files = ['00_create_db_login.sql', '01_schema.sql', '02_shipper_accounts.sql'];
const directory = fileURLToPath(new URL('../database/', import.meta.url));
for (const file of files) {
  const result = spawnSync('sqlcmd.exe', [
    '-S', server, '-E', '-C', '-b', '-I', '-f', '65001', '-l', '10', '-i', file,
  ], {
    cwd: directory,
    windowsHide: true,
    env: {
      ...process.env,
      MAY_CREATE_LOGIN: password ? '1' : '0',
      MAY_APP_PASSWORD: password ? password.replaceAll("'", "''") : ' ',
    },
  });
  if (result.status !== 0) {
    // Không xuất lỗi thô vì SQLCMD có thể nhắc lại nội dung biến.
    const number = result.stdout?.toString().match(/Msg (\d+)/)?.[1];
    console.error('Chạy thất bại:', file, result.error?.code || number || 'Kiểm tra Windows Authentication và chính sách mật khẩu.');
    process.exitCode = 1;
    break;
  }
  console.log('Đã chạy', file);
}
if (!password) {
  console.warn('DB_PASSWORD trống. Chưa tạo login. Điền server/.env và chạy lại db:provision.');
  process.exitCode = 1;
}
