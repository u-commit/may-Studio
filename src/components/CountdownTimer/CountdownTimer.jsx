import useCountdown from '@/hooks/useCountdown';
import styles from './styles.module.scss';

const formatNumber = (number) => String(number).padStart(2, '0');

const CountdownTimer = ({ targetDate }) => {
  const { box, title } = styles;
  const timeLeft = useCountdown(targetDate);

  return (
    <>
      {Object.keys(timeLeft).map((interval) => (
        <span key={interval} className={box}>
          {formatNumber(timeLeft[interval])}{' '}
          <span className={title}>{interval}</span>
        </span>
      ))}
    </>
  );
};

export default CountdownTimer;
