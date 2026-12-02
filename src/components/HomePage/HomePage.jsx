import useHomePage from './hooks/useHomePage.js';
import Banner from '@components/Banner/Banner';
import MyHeader from '@components/Header/Header';
import SalesHomePage from '@components/SalesHomePage/salesHomePage.jsx';
import AdvanceHeading from '@components/AdvanceHeading/AdvanceHeading';
import Info from '@components/Info/Info';
import HeadingListProduct from '../HeadingListProduct/HeadingListProduct';
import PopularProduct from '../PopularProduct/PopularProduct';
import MyFooter from '@components/Footer/Footer';
function HomePage() {
  const {
    listProducts,
    loading,
    slow,
    search,
    category,
    variantsByProductId,
    categories,
    filteredProducts,
    hasSearch,
    showFeaturedBanner,
    applySearch,
  } = useHomePage();
  return (
    <>
      <MyHeader
        products={listProducts}
        categories={categories}
        search={search}
        category={category}
        onSearch={applySearch}
      />
      {!hasSearch && <Banner />}
      {!hasSearch && <Info />}
      {!hasSearch && <AdvanceHeading />}
      {loading && filteredProducts.length === 0 && (
        <p role='status'>
          {slow
            ? 'Máy chủ đang khởi động, vui lòng chờ…'
            : 'Đang tải sản phẩm…'}
        </p>
      )}

      <HeadingListProduct
        data={showFeaturedBanner ? filteredProducts.slice(0, 2) : []}
        variantsByProductId={variantsByProductId}
        showCountdown={showFeaturedBanner}
      />
      <PopularProduct
        data={showFeaturedBanner ? filteredProducts.slice(2) : filteredProducts}
        variantsByProductId={variantsByProductId}
        searchMode={hasSearch}
      />
      {!hasSearch && <SalesHomePage />}
      <MyFooter />
    </>
  );
}
export default HomePage;
