export const MAX_IMAGE_COUNT = 4;
export const MAX_IMAGE_BYTES = 512 * 1024;

/** Đọc hình ảnh. */
export function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không đọc được ảnh đã chọn.'));
    reader.readAsDataURL(file);
  });
}

/** Thực hiện chức năng compress hình ảnh. */
export async function compressImage(
  file,
  { maxSize = 1280, quality = 0.7 } = {}
) {
  if (!file?.type?.startsWith('image/'))
    throw new Error('Vui lòng chọn một tệp ảnh.');
  const source = await readImage(file);
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Không đọc được ảnh. Hãy chọn ảnh JPG, PNG hoặc WebP.'));
    img.src = source;
  });
  const canvas = document.createElement('canvas');
  const scale = Math.min(
    1,
    maxSize / Math.max(image.naturalWidth, image.naturalHeight)
  );
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  let output = canvas.toDataURL('image/jpeg', quality);
  // Giới hạn cả data URL (base64), vì đây là chuỗi thực tế được lưu vào localStorage.
  for (
    let attempt = 0;
    output.length > MAX_IMAGE_BYTES && attempt < 8;
    attempt += 1
  ) {
    const smaller = document.createElement('canvas');
    smaller.width = Math.max(1, Math.round(canvas.width * 0.8));
    smaller.height = Math.max(1, Math.round(canvas.height * 0.8));
    smaller
      .getContext('2d')
      .drawImage(canvas, 0, 0, smaller.width, smaller.height);
    canvas.width = smaller.width;
    canvas.height = smaller.height;
    context.drawImage(smaller, 0, 0);
    output = canvas.toDataURL(
      'image/jpeg',
      Math.max(0.35, quality - attempt * 0.05)
    );
  }
  if (output.length > MAX_IMAGE_BYTES)
    throw new Error('Ảnh vẫn vượt quá 512 KB. Hãy thử ảnh nhỏ hơn.');
  return output;
}
