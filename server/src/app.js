import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { ping } from './db.js';

/** Thực hiện chức năng failure. */
function failure(res, status, code, message) {
  return res.status(status).json({ message, error: { code, message, details: {} } });
}

/** Tạo app. */
export function createApp(checkDatabase = ping) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: config.origins }));
  app.use(express.json({ limit: '128kb' }));
  app.get('/api/v1/health', async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      if (await checkDatabase()) return res.json({ ok: true, database: 'connected' });
    } catch {
      // Không gửi chi tiết kết nối hoặc thông tin đăng nhập tới client.
    }
    const message = 'Chưa kết nối được SQL Server.';
    res.status(503).json({
      ok: false, database: 'unavailable', message,
      error: { code: 'DB_UNAVAILABLE', message, details: {} },
    });
  });
  app.use((_req, res) => failure(res, 404, 'NOT_FOUND', 'Không tìm thấy API.'));
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.status === 413) return failure(res, 413, 'BODY_LIMIT', 'Dữ liệu quá lớn.');
    if (err.status === 400) return failure(res, 400, 'BAD_REQUEST', 'Yêu cầu không hợp lệ.');
    return failure(res, 500, 'INTERNAL_ERROR', 'Lỗi máy chủ.');
  });
  return app;
}
