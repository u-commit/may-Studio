import useHeader from './hooks/useHeader.js';
import BoxIcon from './Boxicon/Boxicon';
import { dataBoxicon, dataMenu } from './constants';
import Menu from './Menu/Menu';
import styles from './styles.module.scss';
import logo from '@icons/images/logo.png';
import { TfiReload } from 'react-icons/tfi';
import { CiHeart } from 'react-icons/ci';
import { PiShoppingCartThin } from 'react-icons/pi';
import classNames from 'classnames';
import SearchOverlay from './SearchOverlay/SearchOverlay';
import { buildShopQuery } from '@components/ShopPage/hooks/shopHelpers';
const { cartIconButton: cartIconButtonClass, cartBadge: cartBadgeClass } =
  styles;
function MyHeader({
  products = [],
  categories = [],
  search = '',
  category = 'all',
  onSearch,
  transparent = true,
}) {
  const {
    navigate,
    fixedPosition,
    searchOpen,
    setSearchOpen,
    cartCount,
    handleOpenSideBar,
  } = useHeader();
  const {
    containerBoxIcon,
    containerMenu,
    containerHeader,
    containerBox,
    container,
    topheader,
    fixHeader,
    heroHeader,
    solidHeader,
    brandLogo,
    utilityIcons,
    rightMenu,
  } = styles;
  return (
    <>
      <div
        className={classNames(container, {
          [topheader]: transparent,
          [fixHeader]: fixedPosition,
          [heroHeader]: transparent && !fixedPosition,
          [solidHeader]: !transparent && !fixedPosition,
        })}
      >
        <div className={containerHeader}>
          <div className={containerBox}>
            <div className={containerBoxIcon}>
              {dataBoxicon.map((item) => {
                return (
                  <BoxIcon key={item.type} type={item.type} href={item.href} />
                );
              })}
            </div>
            <div className={containerMenu}>
              {dataMenu.slice(0, 3).map((item) => {
                return (
                  <Menu
                    key={item.content}
                    content={item.content}
                    href={item.href}
                  />
                );
              })}
            </div>
          </div>
          <div>
            <img src={logo} alt='Mây Studio' className={brandLogo} />
          </div>
          <div className={containerBox}>
            <div className={`${containerMenu} ${rightMenu}`}>
              {dataMenu.slice(3, dataMenu.length).map((item) => {
                return (
                  <Menu
                    key={item.content}
                    content={item.content}
                    href={item.href}
                    onSearchClick={() => setSearchOpen(true)}
                  />
                );
              })}
            </div>
            <div className={`${containerBoxIcon} ${utilityIcons}`}>
              <TfiReload
                style={{
                  fontSize: '20px',
                }}
                onClick={() => handleOpenSideBar('compare')}
              />
              <CiHeart
                style={{
                  fontSize: '25px',
                }}
                onClick={() => handleOpenSideBar('wishlist')}
              />
              <button
                type='button'
                className={cartIconButtonClass}
                aria-label={`Giỏ hàng (${cartCount} sản phẩm)`}
                onClick={() => handleOpenSideBar('cart')}
              >
                <PiShoppingCartThin
                  style={{
                    fontSize: '25px',
                  }}
                />
                {cartCount > 0 && (
                  <span className={cartBadgeClass} aria-hidden='true'>
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      <SearchOverlay
        key={searchOpen ? `open-${search}-${category}` : 'closed'}
        open={searchOpen}
        products={products}
        categories={categories}
        currentSearch={search}
        currentCategory={category}
        onClose={() => setSearchOpen(false)}
        onSearch={(query, selectedCategory) => {
          const queryString = buildShopQuery({
            search: query,
            category: selectedCategory,
          });
          navigate(`/shop${queryString ? `?${queryString}` : ''}`);
          onSearch?.(query, selectedCategory);
          setSearchOpen(false);
        }}
      />
    </>
  );
}
export default MyHeader;
