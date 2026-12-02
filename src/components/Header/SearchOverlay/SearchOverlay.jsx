import useSearchOverlay from '../hooks/useSearchOverlay.js';
import { createPortal } from 'react-dom';
import { FiSearch, FiX } from 'react-icons/fi';
import styles from './styles.module.scss';
function SearchOverlay({
  open,
  products,
  categories,
  currentSearch,
  currentCategory,
  onClose,
  onSearch,
}) {
  const {
    query,
    setQuery,
    category,
    setCategory,
    showAllCategories,
    setShowAllCategories,
    categoryCards,
    submit,
    searchTrending,
    visibleCategories,
  } = useSearchOverlay({
    open,
    products,
    categories,
    currentSearch,
    currentCategory,
    onClose,
    onSearch,
  });
  const {
    overlay,
    closeButton,
    content,
    searchForm,
    trending,
    popularSection,
    categoryGrid,
    categoryCard,
    categoryImage,
    viewAllButton,
  } = styles;
  if (!open) return null;
  return createPortal(
    <div
      className={overlay}
      role='dialog'
      aria-modal='true'
      aria-labelledby='search-overlay-title'
    >
      <button
        className={closeButton}
        type='button'
        onClick={onClose}
        aria-label='Đóng tìm kiếm'
      >
        <FiX />
      </button>
      <main className={content}>
        <h1 id='search-overlay-title'>Bạn đang tìm sản phẩm nào?</h1>
        <form className={searchForm} onSubmit={submit}>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label='Chọn danh mục'
          >
            <option value='all'>Tất cả danh mục</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <input
            autoFocus
            type='search'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='Tìm sản phẩm'
            aria-label='Từ khóa tìm kiếm'
          />
          <button type='submit'>
            <FiSearch /> Tìm kiếm
          </button>
        </form>

        <div className={trending}>
          <span>Từ khóa nổi bật:</span>
          {categories.slice(0, 4).map((item) => (
            <button
              key={item}
              type='button'
              onClick={() => searchTrending(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <section className={popularSection}>
          <h2>Danh mục phổ biến</h2>
          <div className={categoryGrid}>
            {visibleCategories.map((item) => (
              <button
                className={categoryCard}
                key={item.value}
                type='button'
                onClick={() => onSearch('', item.value)}
              >
                <span className={categoryImage}>
                  {item.image ? (
                    <img src={item.image} alt='' />
                  ) : (
                    <span>{item.name.slice(0, 1)}</span>
                  )}
                </span>
                <strong>{item.name}</strong>
                <small>{item.count} sản phẩm</small>
              </button>
            ))}
          </div>
          {categoryCards.length > 3 && (
            <button
              className={viewAllButton}
              type='button'
              onClick={() => setShowAllCategories((current) => !current)}
            >
              {showAllCategories ? 'Thu gọn danh mục' : 'Xem tất cả danh mục'}
            </button>
          )}
        </section>
      </main>
    </div>,
    document.body
  );
}
export default SearchOverlay;
