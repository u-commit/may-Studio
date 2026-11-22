import { useContext } from 'react';
import { SideBarContext } from '@/contexts/SideBarContext.js';
import styles from './styles.module.scss';
import classNames from 'classnames';
import { IoClose } from 'react-icons/io5';
import LogIn from '../ContentSideBar/Login/Login';
import Compare from '../ContentSideBar/Compare/Compare';
import WhisList from '../ContentSideBar/WhishList/WhishList';
import Cart from '../ContentSideBar/Cart/Cart';
import Account from '../ContentSideBar/Account/Account';
function SideBar() {
  const { container, overlay, sideBar, slideSideBar, boxIcon } = styles;
  const { isOpen, setIsOpen, type } = useContext(SideBarContext);
  const handleToggle = () => {
    setIsOpen(!isOpen);
  };
  const handleRenderContent = () => {
    switch (type) {
      case 'login':
        return <LogIn key={isOpen ? 'open' : 'closed'} />;
      case 'compare':
        return <Compare />;
      case 'wishlist':
        return <WhisList />;
      case 'cart':
        return <Cart />;
      case 'account':
        return <Account />;
      default:
        break;
    }
  };
  return (
    <div className={container}>
      <div
        className={classNames({
          [overlay]: isOpen,
        })}
        onClick={handleToggle}
      />

      <div
        className={classNames(sideBar, {
          [slideSideBar]: isOpen,
        })}
      >
        {isOpen && (
          <div className={boxIcon} onClick={handleToggle}>
            <IoClose />
          </div>
        )}
        {handleRenderContent()}
      </div>
    </div>
  );
}

export default SideBar;
