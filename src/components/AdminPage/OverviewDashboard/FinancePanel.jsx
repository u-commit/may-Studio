import { useState } from 'react';
import { FiDownload, FiPlus } from 'react-icons/fi';
import { financeEntries, localDay, yearlyReport } from './financeReport';
import useExpenses from './useExpenses';
import styles from './styles.module.scss';

const money = (value) => `${value.toLocaleString('vi-VN')} ₫`;
const series = [
  { key: 'income', label: 'Tổng thu' },
  { key: 'expense', label: 'Tổng chi' },
];

function MonthlyChart({ report, today }) {
  const { months, year } = report;
  const count = year === today.getFullYear() ? today.getMonth() + 1 : 12;
  const maximum = Math.max(
    1,
    ...months.flatMap(({ income, expense }) => [income, expense])
  );
  const unit = maximum >= 1e6 ? 1e6 : maximum >= 1000 ? 1000 : 1;
  const step = 10 ** Math.floor(Math.log10(maximum / 4));
  const ceiling = Math.ceil(maximum / (step * 4)) * step * 4;
  const x = (month) => 62 + (month - 1) * 53;
  const y = (amount) => 188 - (amount / ceiling) * 152;
  return (
    <svg
      className={styles.chart}
      viewBox='0 0 670 222'
      role='img'
      aria-label={`Thu và chi từng tháng năm ${year}`}
    >
      <text x='8' y='16'>
        {unit === 1e6 ? 'Triệu đồng' : unit === 1000 ? 'Nghìn đồng' : 'Đồng'}
      </text>
      {[0, 1, 2, 3, 4].map((i) => {
        const value = (ceiling * i) / 4;
        return (
          <g key={i}>
            <line
              className={styles.grid}
              x1='62'
              x2='645'
              y1={y(value)}
              y2={y(value)}
            />
            <text x='52' y={y(value) + 4} textAnchor='end'>
              {(value / unit).toLocaleString('vi-VN')}
            </text>
          </g>
        );
      })}
      {months.map(({ month }) => (
        <text key={month} x={x(month)} y='211' textAnchor='middle'>
          T{month}
        </text>
      ))}
      {series.map(({ key, label }) => {
        const visible = months.slice(0, count);
        const last = visible.at(-1);
        return (
          <g key={key} className={styles[key]}>
            <title>{label}</title>
            <polyline
              points={visible
                .map((m) => `${x(m.month)},${y(m[key])}`)
                .join(' ')}
            />
            <circle cx={x(last.month)} cy={y(last[key])} r='4' />
          </g>
        );
      })}
    </svg>
  );
}

export default function FinancePanel({ orders }) {
  const today = new Date();
  const { expenses, addExpense } = useExpenses();
  const [year, setYear] = useState(today.getFullYear());
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const entries = financeEntries(orders, expenses);
  const years = [
    ...new Set([
      year,
      today.getFullYear(),
      ...entries.map((entry) => Number(entry.date.slice(0, 4))),
    ]),
  ].sort((a, b) => b - a);
  const report = yearlyReport(entries, year);

  function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const date = form.get('date');
    const amount = Number(form.get('amount'));
    const description = form.get('description').trim();
    if (!description || !Number.isSafeInteger(amount) || amount <= 0) {
      setError('Nhập nội dung và số tiền nguyên dương.');
      return;
    }
    if (!addExpense({ date, amount, description })) {
      setError('Không lưu được khoản chi trên trình duyệt. Vui lòng thử lại.');
      return;
    }
    setError('');
    setYear(Number(date.slice(0, 4)));
    setEditing(false);
  }

  async function download() {
    setExporting(true);
    setError('');
    try {
      const { default: exportFinance } = await import('./exportFinance');
      await exportFinance(report);
    } catch {
      setError('Không xuất được file Excel. Vui lòng thử lại.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className={styles.panel} aria-label='Thu chi theo tháng'>
      <header>
        <h2>Thu chi theo tháng</h2>
        <div className={styles.tools}>
          <select
            aria-label='Năm báo cáo'
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {years.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <button
            type='button'
            aria-expanded={editing}
            onClick={() => {
              setEditing(!editing);
              setError('');
            }}
          >
            <FiPlus aria-hidden='true' /> Ghi khoản chi
          </button>
          <button type='button' onClick={download} disabled={exporting}>
            <FiDownload aria-hidden='true' />{' '}
            {exporting ? 'Đang xuất…' : 'Xuất Excel'}
          </button>
        </div>
      </header>
      {editing && (
        <form className={styles.expenseForm} onSubmit={save}>
          <label>
            Ngày chi
            <input
              required
              type='date'
              name='date'
              defaultValue={localDay(today)}
              max={localDay(today)}
              min='0001-01-01'
            />
          </label>
          <label>
            Nội dung chi
            <input required name='description' maxLength={200} />
          </label>
          <label>
            Số tiền (đồng)
            <input required name='amount' type='number' min='1' step='1' />
          </label>
          <button type='submit'>Lưu khoản chi</button>
        </form>
      )}
      {error && <p role='alert'>{error}</p>}
      <dl className={styles.financeTotals}>
        {series.map(({ key, label }) => (
          <div key={key} className={styles[key]}>
            <dt>{label}</dt>
            <dd>{money(report.totals[key])}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.financeNote}>
        Thu từ đơn hoàn tất · Chi từ các khoản đã ghi
      </p>
      {report.transactions.length ? (
        <MonthlyChart report={report} today={today} />
      ) : (
        <p className={styles.empty}>
          Chưa có giao dịch thu chi trong năm {year}.
        </p>
      )}
      <details className={styles.revenueTable}>
        <summary>Xem bảng thu chi</summary>
        <table>
          <thead>
            <tr>
              <th>Tháng</th>
              <th>Thu</th>
              <th>Chi</th>
            </tr>
          </thead>
          <tbody>
            {report.months.map(({ month, income, expense }) => (
              <tr key={month}>
                <th scope='row'>
                  {month}/{year}
                </th>
                <td>{money(income)}</td>
                <td>{money(expense)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
