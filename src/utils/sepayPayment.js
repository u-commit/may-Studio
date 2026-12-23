/** Thực hiện chức năng plain memo. */
function plainMemo(value) {
  return String(value ?? '')
    .replace(/[đĐ]/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Lấy sepay thanh toán. */
export function getSepayPayment(receiver, amount, reference) {
  const bank = String(receiver?.bank ?? '').trim();
  const bankName = String(receiver?.bankName ?? bank).trim();
  const accountNumber = String(receiver?.accountNumber ?? '').trim();
  const accountName = String(receiver?.accountName ?? '').trim();
  const transferCode = plainMemo(reference);
  const memo = [plainMemo(receiver?.memoPrefix), transferCode]
    .filter(Boolean)
    .join(' ');
  const total = Number(amount);
  const configured = Boolean(bank && accountNumber && accountName);
  const ready =
    configured &&
    Number.isSafeInteger(total) &&
    total > 0 &&
    Boolean(transferCode);
  let qrUrl = '';

  if (ready) {
    const url = new URL('https://vietqr.app/img');
    url.search = new URLSearchParams({
      bank,
      acc: accountNumber,
      amount: String(total),
      des: memo,
      template: 'qronly',
      showinfo: 'true',
      holder: plainMemo(accountName),
    }).toString();
    qrUrl = url.toString();
  }

  return {
    configured,
    ready,
    bankName,
    accountNumber,
    accountName,
    amount: total,
    memo,
    qrUrl,
  };
}
