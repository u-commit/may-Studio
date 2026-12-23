import useScrollHandling from '@/hooks/useScrollHandling';
import { useContext, useState } from 'react';
import { SideBarContext } from '../../../contexts/SideBarContext.js';
import useCartItems from '@/hooks/useCartItems';
import { useNavigate } from 'react-router-dom';
/** Quản lý trạng thái và thao tác header cho component. */
export default function useHeader() {
  const navigate = useNavigate();
  const { scrollPosition } = useScrollHandling();
  const fixedPosition = scrollPosition > 100;
  const [searchOpen, setSearchOpen] = useState(false);
  const { count: cartCount } = useCartItems();
  const { setIsOpen, setType } = useContext(SideBarContext);
  /** Xử lý open side bar. */
  const handleOpenSideBar = (type) => {
    setIsOpen(true);
    setType(type);
  };
  return {
    navigate,
    fixedPosition,
    searchOpen,
    setSearchOpen,
    cartCount,
    handleOpenSideBar,
  };
}
