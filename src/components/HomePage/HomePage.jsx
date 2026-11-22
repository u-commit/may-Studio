import Banner from '@components/Banner/Banner';
import MyHeader from '@components/Header/Header';
import SalesHomePage from '@components/SalesHomePage/salesHomePage.jsx';
import AdvanceHeading from '@components/AdvanceHeading/AdvanceHeading';
import Info from '@components/Info/Info';
import HeadingListProduct from '../HeadingListProduct/HeadingListProduct';
import { useMemo, useState } from 'react';
import PopularProduct from '../PopularProduct/PopularProduct';
import MyFooter from '@components/Footer/Footer';
import useProducts from '@/hooks/useProducts';
import useStorefrontVariants from '../ProductItem/useStorefrontVariants';
import { getSellingInfo } from '@/utils/sellingInfo';

function getCategoryName(product) {
  const category = product.category ?? product.categoryName ?? product.type;
  if (typeof category === 'string') return category;
  return category?.name ?? category?.title ?? '';
}

function HomePage() {
  const { products: listProducts, error: loadError, stale, slow, retry } = useProducts();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const variantsByProductId = useStorefrontVariants(listProducts);


  const categories = useMemo(
    () => [...new Set(listProducts.filter((product) => product.status !== 'draft' && getSellingInfo(variantsByProductId.get(String(product.id))).inStock).map(getCategoryName).filter(Boolean))],
    [listProducts, variantsByProductId]
  );
  const filteredProducts = useMemo(
    () =>
      listProducts.filter((product) => {
        if (product.status === 'draft') return false;
        const searchableText =
          `${product.name ?? ''} ${product.description ?? ''} ${getCategoryName(product)} ${product.manufacturer?.name ?? product.manufacturer ?? ''}`.toLocaleLowerCase(
            'vi'
          );
        const matchesSearch = searchableText.includes(
          search.trim().toLocaleLowerCase('vi')
        );
        const matchesCategory =
          category === 'all' || getCategoryName(product) === category;
        return matchesSearch && matchesCategory;
      }),
    [listProducts, search, category]
  );
  const hasSearch = Boolean(search.trim());
  const showFeaturedBanner = category === 'all' && !hasSearch;

  function applySearch(nextSearch, nextCategory) {
    setSearch(nextSearch);
    setCategory(nextCategory);
    window.setTimeout(() => {
      document
        .getElementById('product-list')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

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
      {slow && <p>Máy chủ đang khởi động, vui lòng chờ...</p>}
      {stale && <p>Đang hiển thị dữ liệu đã lưu, có thể chưa mới nhất <button onClick={retry}>Tải lại</button></p>}
      {loadError && <p role='alert'>{loadError.message} <button onClick={retry}>Thử lại</button></p>}
      {!loadError &&
        filteredProducts.length === 0 &&
        listProducts.length > 0 && <p>Không tìm thấy sản phẩm phù hợp.</p>}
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
