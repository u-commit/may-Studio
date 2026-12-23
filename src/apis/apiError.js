/** Chuẩn hóa api lỗi. */
export function normalizeApiError(error) {
  if (error?.code === 'cancelled' || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
    return Object.assign(new Error('Yêu cầu đã bị hủy.'), { status: error?.response?.status, code: 'cancelled', cause: error });
  }
  const status = error?.response?.status ?? error?.status;
  const timeout = error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT';
  const code = status === 401 ? 'unauthorized' : timeout ? 'timeout' : !error?.response ? 'network' : status >= 500 ? 'server' : 'client';
  const serverMessage = error?.response?.data?.message;
  const messages = {
    network: 'Không thể kết nối mạng. Vui lòng kiểm tra kết nối và thử lại.',
    timeout: 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.',
    unauthorized: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    server: 'Máy chủ đang bận. Vui lòng thử lại sau.',
    client: serverMessage || error?.message || 'Yêu cầu không hợp lệ.',
    cancelled: 'Yêu cầu đã bị hủy.',
  };
  return Object.assign(new Error(code === 'client' && serverMessage ? serverMessage : messages[code]), { status, code, cause: error });
}
