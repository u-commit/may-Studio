import writeXlsxFile from 'write-excel-file';

/** Thực hiện xử lý label. */
const label = (value) => ({ value, type: String });
/** Thực hiện xử lý money. */
const money = (value) => ({ value, type: Number, format: '#,##0' });
/** Thực hiện xử lý heading. */
const heading = (labels) =>
  labels.map((value) => ({
    ...label(value),
    fontWeight: 'bold',
    backgroundColor: '#204963',
    color: '#FFFFFF',
  }));

/** Xuất tài chính. */
export default function exportFinance({ year, months, totals, transactions }) {
  const summary = [
    heading([`Tháng / ${year}`, 'Thu (đ)', 'Chi (đ)']),
    ...months.map(({ month, income, expense }) => [
      label(`Tháng ${month}`),
      money(income),
      money(expense),
    ]),
    [label('Tổng cộng'), money(totals.income), money(totals.expense)].map(
      (cell) => ({
        ...cell,
        fontWeight: 'bold',
        backgroundColor: '#ECF3F7',
      })
    ),
  ];
  const detail = [
    heading(['Ngày', 'Mã đơn / Nội dung chi', 'Thu (đ)', 'Chi (đ)']),
    ...transactions.map(({ date, description, type, amount }) => [
      label(date.split('-').reverse().join('/')),
      label(description),
      type === 'income' ? money(amount) : null,
      type === 'expense' ? money(amount) : null,
    ]),
  ];
  return writeXlsxFile([summary, detail], {
    sheets: ['Thu chi theo tháng', 'Chi tiết giao dịch'],
    columns: [
      [{ width: 20 }, { width: 23 }, { width: 23 }],
      [{ width: 16 }, { width: 52 }, { width: 23 }, { width: 23 }],
    ],
    fileName: `thu-chi-${year}.xlsx`,
  });
}
