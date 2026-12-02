import useScrollHandling from '@/hooks/useScrollHandling';
import { useContext, useState } from 'react';
import { SideBarContext } from '../../../contexts/SideBarContext.js';
import useCartItems from '@/hooks/useCartItems';
import { useNavigate } from 'react-router-dom';
export default function useHeader() {
  const navigate = useNavigate();
  const { scrollPosition } = useScrollHandling();
  const fixedPosition = scrollPosition > 100;
  const [searchOpen, setSearchOpen] = useState(false);
  const { count: cartCount } = useCartItems();
  const { setIsOpen, setType } = useContext(SideBarContext);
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
