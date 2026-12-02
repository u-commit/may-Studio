import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiLogOut, FiUser } from 'react-icons/fi';
import { useAuth } from '../../../contexts/useAuth';
import { SideBarContext } from '../../../contexts/SideBarContext.js';
import styles from './styles.module.scss';

const { profileLink: profileLinkClass } = styles;

function Account() {
  const { user, signOut } = useAuth();
  const { setIsOpen } = useContext(SideBarContext);
  const navigate = useNavigate();
  const name =
    user?.name ??
    user?.fullName ??
    user?.username ??
    user?.email ??
    'Khách hàng';
  const Identifier = user?.email ?? user?.username ?? '';

  function handleSignOut() {
    signOut();
    setIsOpen(false);
    navigate('/');
  }
  const { account, avatar, eyebrow, identifier, status, signOutButton } =
    styles;
  return (
    <section className={account}>
      <div className={avatar}>
        {user?.avatarUrl ? <img src={user.avatarUrl} alt='' /> : <FiUser />}
      </div>
      <p className={eyebrow}>TÀI KHOẢN KHÁCH HÀNG</p>
      <h2>{name}</h2>
      {Identifier && <p className={identifier}>{Identifier}</p>}
      <span className={status}>Đang hoạt động</span>
      {['user', 'customer'].includes(
        String(user?.role ?? user?.roleName).toLowerCase()
      ) && (
        <Link
          className={profileLinkClass}
          to='/user'
          onClick={() => setIsOpen(false)}
        >
          Xem thông tin khách hàng
        </Link>
      )}
      <button className={signOutButton} type='button' onClick={handleSignOut}>
        <FiLogOut /> Đăng xuất
      </button>
    </section>
  );
}

export default Account;
