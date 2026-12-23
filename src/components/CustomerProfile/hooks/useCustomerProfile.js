import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import * as api from '../../../apis/customerService';
import { AuthContext } from '../../../contexts/authContext';
import { avatarError, codeError, contactError, nameError } from '../../../utils/customerValidation';

/** Quản lý trạng thái và thao tác yêu cầu cho component. */
export function useRequest() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  /** Thực hiện chức năng run. */
  async function run(work, success) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const value = await work();
      if (success) toast.success(success);
      return value;
    } catch (reason) {
      setError(reason.message);
      toast.error(reason.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run, clearError: () => setError('') };
}
/** Quản lý trạng thái và thao tác resource cho component. */
export function useResource(load) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    load().then(value => { if (active) setData(value); })
      .catch(reason => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load, attempt]);
  /** Thử lại. */
  const retry = () => { setError(''); setLoading(true); setAttempt(n => n + 1); };
  return { data, setData, loading, error, retry };
}
/** Quản lý trạng thái và thao tác khách hàng hồ sơ cho component. */
export function useCustomerProfile() {
  const resource = useResource(api.getProfile);
  const action = useRequest();
  /** Cập nhật. */
  const update = (work, message) => action.run(async () => {
    const patch = await work();
    resource.setData(user => ({ ...user, ...patch }));
    return patch;
  }, message);
  return { ...resource, profile: resource.data, action,
    save: data => update(() => api.updateProfile(data), 'Đã lưu hồ sơ.'),
    avatar: file => update(() => api.uploadAvatar(file), file ? 'Đã đổi ảnh đại diện.' : 'Đã xóa ảnh đại diện.'),
    send: (method, value, toastContainerId) => action.run(() =>
      method === 'email' ? api.changeEmail(value, toastContainerId) : api.changePhone(value, toastContainerId)),
    verify: (method, body) => update(() => method === 'email' ? api.verifyEmail(body) : api.verifyPhone(body), 'Đã xác minh thông tin liên hệ.'),
  };
}

// Show the signed-in customer's existing details while fetching the latest profile.
/** Quản lý trạng thái và thao tác editable khách hàng hồ sơ cho component. */
export function useEditableCustomerProfile(user) {
  const { session, syncCustomerProfile } = useContext(AuthContext);
  const model = useCustomerProfile();
  const token = session?.token;
  const latest = model.profile;
  useEffect(() => {
    if (latest && token) syncCustomerProfile?.(token, latest);
  }, [latest, token, syncCustomerProfile]);
  return { ...model, profile: { ...user, ...latest } };
}

/** Quản lý trạng thái và thao tác ảnh đại diện editor cho component. */
export function useAvatarEditor() {
  const [source, setSource] = useState('');
  const [offset, setOffset] = useState(50);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const canvasRef = useRef(null);
  const changeOffset = useCallback((value) => { setReady(false); setOffset(value); }, []);
  const reset = useCallback(() => { setSource(''); setOffset(50); setError(''); setReady(false); }, []);
  /** Chọn. */
  function select(file) {
    reset();
    const issue = avatarError(file);
    if (issue) { setError(issue); return; }
    setSource(URL.createObjectURL(file));
  }
  useEffect(() => {
    if (!source) return;
    return () => URL.revokeObjectURL(source);
  }, [source]);
  useEffect(() => {
    if (!source) return;
    const image = new Image();
    let active = true;
    image.onload = () => {
      if (!active || !canvasRef.current) return;
      const size = Math.min(image.width, image.height);
      canvasRef.current.getContext('2d').drawImage(image, (image.width - size) * offset / 100,
        (image.height - size) * offset / 100, size, size, 0, 0, 320, 320);
      setReady(true);
    };
    image.onerror = () => { if (active) setError('Không thể đọc ảnh. Hãy chọn ảnh khác.'); };
    image.src = source;
    return () => { active = false; };
  }, [source, offset]);
  /** Lưu. */
  async function save(upload) {
    const blob = await new Promise(resolve => canvasRef.current.toBlob(resolve, 'image/png'));
    if (!blob) { setError('Không thể cắt ảnh. Vui lòng thử lại.'); return; }
    if (await upload(new File([blob], 'avatar.png', { type: 'image/png' }))) reset();
  }
  return { source, offset, setOffset: changeOffset, ready, error, canvasRef, select, reset, save };
}

/** Quản lý trạng thái và thao tác contact verification cho component. */
export function useContactVerification(method, model, onClose) {
  const [value, setValue] = useState('');
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [now, setNow] = useState(Date.now);
  const [issue, setIssue] = useState('');
  const label = method === 'email' ? 'Email' : 'Số điện thoại';
  useEffect(() => {
    if (!challenge) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [challenge]);
  const seconds = challenge ? Math.max(0, Math.ceil((Date.parse(challenge.resendAvailableAt) - now) / 1000)) : 0;
  const expired = challenge && now >= Date.parse(challenge.expiresAt);
  /** Gửi. */
  async function send() {
    const error = contactError(method, value);
    setIssue(error);
    if (error) return;
    const next = await model.send(method, value, 'customer-verification');
    if (next) { setNow(Date.now()); setChallenge(next); setCode(''); }
  }
  /** Gửi. */
  async function submit(e) {
    e.preventDefault();
    if (!challenge) return send();
    const error = codeError(code);
    setIssue(error);
    if (!error && await model.verify(method, { challengeId: challenge.challengeId, code })) onClose();
  }
  return { value, setValue, code, setCode, challenge, issue, label, seconds, expired, send, submit };
}

/** Quản lý trạng thái và thao tác hồ sơ biểu mẫu cho component. */
export function useProfileForm(profile) {
  const [fullName, setName] = useState(profile.fullName);
  const [displayName, setDisplay] = useState(profile.displayName || '');
  const issues = [nameError(fullName), displayName && nameError(displayName)];
  return { fullName, setName, displayName, setDisplay, issues };
}
