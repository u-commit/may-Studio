import styles from './styles.module.scss';
import Button from '@components/Button/Button.jsx';
function PageHeading({ pageTitle, showAddProduct, onAddProduct }) {
  const { pageHeading, primaryButton } = styles;
  return (
    <div className={pageHeading}>
      <div>
        <h1>{pageTitle}</h1>
      </div>
      {showAddProduct && (
        <Button
          variant='admin-primary'
          content='Thêm sản phẩm'
          className={primaryButton}
          onClick={onAddProduct}
        />
      )}
    </div>
  );
}
export default PageHeading;
