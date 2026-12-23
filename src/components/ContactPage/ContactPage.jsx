import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiMail, FiMessageCircle } from 'react-icons/fi';
import MyFooter from '@components/Footer/Footer';
import MyHeader from '@components/Header/Header';
import MainLayout from '@components/Layout/Layout';
import Button from '@components/Button/Button';
import styles from './styles.module.scss';

const { page, breadcrumb, intro, eyebrow, title, introText, content, contactCard, cardIcon, cardTitle, cardText, formCard, formGrid, field, messageField, submitRow, note, success } = styles;

function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  function submitContact(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const subject = String(formData.get('subject') || 'Tin nhắn gửi Mây Studio').trim();
    const message = String(formData.get('message') || '').trim();
    const body = `Tên: ${name}\nEmail: ${email}\n\n${message}`;
    const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    setSubmitted(true);
  }

  return (
    <>
      <MyHeader transparent={false} />
      <MainLayout>
        <div className={page}>
          <nav className={breadcrumb} aria-label='Đường dẫn'>
            <Link to='/'>Trang chủ</Link><span>›</span><span>Liên hệ</span>
          </nav>
          <section className={intro}>
            <p className={eyebrow}>MÂY STUDIO · CHÚNG TÔI LUÔN SẴN SÀNG LẮNG NGHE</p>
            <h1 className={title}>Liên hệ với Mây</h1>
            <p className={introText}>Bạn cần tư vấn về sản phẩm, đơn hàng hay cần hỗ trợ? Gửi lời nhắn cho đội ngũ Mây Studio, chúng tôi sẽ hỗ trợ bạn sớm nhất có thể.</p>
          </section>

          <div className={content}>
            <aside className={contactCard}>
              <div className={cardIcon}><FiMessageCircle aria-hidden='true' /></div>
              <h2 className={cardTitle}>Mây Studio</h2>
              <p className={cardText}>Chia sẻ câu hỏi hoặc góp ý của bạn qua biểu mẫu. Khi gửi, ứng dụng email trên thiết bị sẽ mở để bạn hoàn tất việc gửi thư.</p>
              <div className={note}><FiMail aria-hidden='true' /><span>Chưa có máy chủ nhận liên hệ trong ứng dụng. Email của bạn sẽ không được gửi cho đến khi bạn bấm gửi trong ứng dụng email.</span></div>
              <Link to='/shop' className={styles.shopLink}>Khám phá cửa hàng <FiArrowUpRight aria-hidden='true' /></Link>
            </aside>

            <form className={formCard} onSubmit={submitContact}>
              <h2 className={cardTitle}>Gửi lời nhắn</h2>
              <div className={formGrid}>
                <label className={field}>Họ và tên<input name='name' autoComplete='name' required maxLength={100} placeholder='Tên của bạn' /></label>
                <label className={field}>Email<input name='email' type='email' autoComplete='email' required maxLength={254} placeholder='you@example.com' /></label>
                <label className={`${field} ${messageField}`}>Chủ đề<input name='subject' required maxLength={120} placeholder='Bạn cần Mây hỗ trợ điều gì?' /></label>
                <label className={`${field} ${messageField}`}>Nội dung<textarea name='message' required minLength={10} maxLength={4000} rows={6} placeholder='Viết lời nhắn của bạn tại đây...' /></label>
              </div>
              <div className={submitRow}>
                <Button content='Mở ứng dụng email' type='submit' />
                {submitted && <p className={success} role='status'>Đã mở cửa sổ soạn email. Hãy chọn người nhận và gửi thư để hoàn tất.</p>}
              </div>
            </form>
          </div>
        </div>
      </MainLayout>
      <MyFooter />
    </>
  );
}

export default ContactPage;
