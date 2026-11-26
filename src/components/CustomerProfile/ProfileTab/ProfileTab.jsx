import { useId } from 'react';
import { FiUser } from 'react-icons/fi';
import Button from '../../Button/Button';
import { useAvatarEditor, useProfileForm } from '../hooks/useCustomerProfile';
import './styles.module.scss';

export function ProfileNameForm({ model, children, disabled = false, inline = false }) {
  const { fullName, setName, displayName, setDisplay, issues } = useProfileForm(model.profile);
  const id = useId();

  const busy = disabled || model.action.busy;
  const changed = fullName !== model.profile.fullName || displayName !== (model.profile.displayName || '');

  function cancel() {
    setName(model.profile.fullName || '');
    setDisplay(model.profile.displayName || '');
    model.action.clearError?.();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || issues.some(Boolean) || !changed) return;
    await model.save({ fullName: fullName.trim(), displayName: displayName.trim() });
  }

  return (
    <form className="customer-form profile-tab__form" onSubmit={submit} noValidate>
      <div className="profile-tab__field">
        <label htmlFor={id + '-name'}>Họ tên</label>
        <input id={id + '-name'} autoComplete="name" required value={fullName ?? ''}
          disabled={busy} onChange={event => setName(event.target.value)}
          aria-invalid={changed && !!issues[0]} aria-describedby={changed && issues[0] ? id + '-name-error' : undefined} />
        {changed && issues[0] && <small id={id + '-name-error'} role="alert">{issues[0]}</small>}
      </div>

      <div className="profile-tab__field">
        <label htmlFor={id + '-display'}>Tên hiển thị</label>
        <input id={id + '-display'} autoComplete="nickname" value={displayName}
          disabled={busy} onChange={event => setDisplay(event.target.value)}
          aria-invalid={changed && !!issues[1]} aria-describedby={changed && issues[1] ? id + '-display-error' : undefined} />
        {changed && issues[1] && <small id={id + '-display-error'} role="alert">{issues[1]}</small>}
      </div>

      {children}
      {model.action.error && <p role="alert">{model.action.error}</p>}
      <div className="profile-tab__actions">
        <Button type="submit" size="compact" className="customer-primary" disabled={busy || !changed || issues.some(Boolean)} content="Lưu hồ sơ" />
        {inline && <Button type="button" size="compact" disabled={busy || !changed} onClick={cancel} content="Hủy" />}
      </div>
    </form>
  );
}

export function ProfileAvatarEditor({ model, onClose }) {
  const { profile, action } = model;
  const editor = useAvatarEditor();
  const hint = useId();

  async function saveImage(file) {
    const result = await model.avatar(file);
    if (result) onClose?.();
    return result;
  }

  return (
    <div className="profile-tab__photo">
      {editor.source ? <canvas width="320" height="320" aria-label="Xem trước ảnh đã cắt" ref={editor.canvas} />
        : profile.avatarUrl ? <img alt="Ảnh đại diện" src={profile.avatarUrl} />
        : <span className="profile-tab__placeholder"><FiUser aria-hidden="true" /></span>}
      <label className="profile-tab__picker">Chọn ảnh<input type="file" accept="image/jpeg,image/png"
        aria-describedby={hint} disabled={action.busy}
        onChange={event => {
          if (event.target.files[0]) editor.select(event.target.files[0]);
          event.target.value = '';
        }} /></label>
      <small id={hint}>JPG hoặc PNG, tối đa 1&nbsp;MB</small>
      {editor.error && <small role="alert">{editor.error}</small>}
      {action.error && <p role="alert">{action.error}</p>}
      {editor.source && <>
        <label className="profile-tab__position">Vị trí cắt<input type="range" min="0" max="100"
          value={editor.offset} disabled={action.busy} onChange={event => editor.setOffset(Number(event.target.value))} /></label>
        <div className="profile-tab__actions">
          <Button type="button" size="compact" disabled={action.busy} onClick={editor.reset} content="Hủy cắt ảnh" />
          <Button type="button" size="compact" className="customer-primary" disabled={!editor.ready || action.busy}
            onClick={() => editor.save(saveImage)} content="Lưu ảnh" />
        </div>
      </>}
      {profile.avatarUrl && !editor.source && <Button type="button" size="compact" className="profile-tab__remove"
        disabled={action.busy} onClick={() => saveImage(null)} content="Xóa ảnh" />}
    </div>
  );
}

export default function ProfileTab({ model }) {
  return (
    <section className="profile-tab">
      <h2>Hồ sơ của tôi</h2>
      <div className="profile-tab__columns">
        <ProfileNameForm model={model} />
        <ProfileAvatarEditor model={model} />
      </div>
    </section>
  );
}
