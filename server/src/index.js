import { createApp } from './app.js';
import { config } from './config.js';
import { closePool } from './db.js';

const server = createApp().listen(config.port, 'localhost', () => {
  console.log('API đang lắng nghe tại http://localhost:' + config.port + '/api/v1');
});
server.on('error', error => {
  console.error('Không mở được cổng HTTP.', error.code);
  process.exitCode = 1;
});

/** Dừng. */
function stop() {
  server.close(() => closePool().catch(() => { process.exitCode = 1; }));
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
