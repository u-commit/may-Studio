import { useContext, useEffect } from 'react';
import { FiUser } from 'react-icons/fi';
import MyHeader from '../Header/Header';
import LogIn from '../ContentSideBar/Login/Login';
import { SideBarContext } from '../../contexts/SideBarContext.js';
import styles from './styles.module.scss';

const {
  page: pageClass,
  heading: headingClass,
  content: contentClass,
  panel: panelClass,
} = styles;

export default function AccountPage() {
  const { setIsOpen } = useContext(SideBarContext);
  useEffect(() => setIsOpen(false), [setIsOpen]);
  return (
    <div className={pageClass}>
      <MyHeader transparent={false} />
      <div className={headingClass}>
        <FiUser aria-hidden='true' /> TÀI KHOẢN CỦA TÔI
      </div>
      <main className={contentClass}>
        <section className={panelClass} aria-label='Đăng nhập hoặc đăng ký'>
          <LogIn pageMode />
        </section>
      </main>
    </div>
  );
}
