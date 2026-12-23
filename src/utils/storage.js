const memory = new Map();

/** Thực hiện chức năng local storage available. */
function localStorageAvailable() {
  try {
    return typeof window !== 'undefined' && window.localStorage;
  } catch {
    return false;
  }
}

/** Lấy mục. */
export function getItem(key) {
  try {
    const storage = localStorageAvailable();
    return storage ? storage.getItem(key) : (memory.get(key) ?? null);
  } catch {
    return memory.get(key) ?? null;
  }
}

/** Cập nhật mục. */
export function setItem(key, value) {
  const previous = getItem(key);
  try {
    const storage = localStorageAvailable();
    if (storage) storage.setItem(key, String(value));
    else memory.set(key, String(value));
    return true;
  } catch {
    if (previous === null) memory.delete(key);
    else memory.set(key, previous);
    return false;
  }
}

/** Xóa mục. */
export function removeItem(key) {
  try {
    const storage = localStorageAvailable();
    if (storage) storage.removeItem(key);
    memory.delete(key);
    return true;
  } catch {
    return false;
  }
}

/** Lấy json. */
export function getJSON(key, fallback) {
  try {
    const raw = getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Cập nhật json. */
export function setJSON(key, value) {
  try {
    return setItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
}

/** Đặt lại memory storage. */
export function resetMemoryStorage() {
  memory.clear();
}
