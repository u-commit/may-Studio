import { useContext, useEffect } from 'react';
import { FiUser } from 'react-icons/fi';
import MyHeader from '../Header/Header';
import LogIn from '../ContentSideBar/Login/Login';
import { SideBarContext } from '../../contexts/SideBarContext.js';
import styles from './styles.module.scss';

export default function AccountPage() {
  const { setIsOpen } = useContext(SideBarContext);
  useEffect(() => setIsOpen(false), [setIsOpen]);
  return (
    <div className={styles.page}>
      <MyHeader transparent={false} />
      <div className={styles.heading}><FiUser aria-hidden="true" /> TÀI KHOẢN CỦA TÔI</div>
      <main className={styles.content}>
        <section className={styles.panel} aria-label="Đăng nhập hoặc đăng ký">
          <LogIn pageMode />
        </section>
      </main>
    </div>
  );
}
