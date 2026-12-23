/** Thực hiện chức năng local day. */
export function localDay(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

/** Thực hiện chức năng tài chính danh sách bản ghi. */
export function financeEntries(orders, expenses) {
  const entries = expenses.map(({ date, description, amount }) => ({
    date,
    description,
    amount,
    type: 'expense',
  }));
  for (const order of orders) {
    if (order.status !== 'done') continue;
    const date = [
      order.deliveryProof?.takenAt,
      order.timeline?.find((step) => step.status === 'done')?.at,
      order.createdAt,
    ]
      .filter(Boolean)
      .map((value) => new Date(value))
      .find((value) => Number.isFinite(value.getTime()));
    const amount = Number(order.total);
    if (date && Number.isFinite(amount) && amount >= 0) {
      entries.push({
        date: localDay(date),
        description: String(order.id),
        amount,
        type: 'income',
      });
    }
  }
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

/** Thực hiện chức năng yearly báo cáo. */
export function yearlyReport(entries, year) {
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    income: 0,
    expense: 0,
  }));
  const transactions = entries.filter((entry) =>
    entry.date.startsWith(year + '-')
  );
  const totals = { income: 0, expense: 0 };
  for (const { date, type, amount } of transactions) {
    months[Number(date.slice(5, 7)) - 1][type] += amount;
    totals[type] += amount;
  }
  return { year, months, totals, transactions };
}
