import { useEffect, useState } from 'react';
import { getJSON } from '@/utils/storage';

// Individual keys let two admin tabs record expenses without overwriting each other.
const prefix = 'may-studio-expense:';
function readExpenses() {
  let keys;
  try {
    keys = Object.keys(window.localStorage);
  } catch {
    return [];
  }
  return keys
    .filter((key) => key.startsWith(prefix))
    .map((key) => getJSON(key, null))
    .filter(
      (row) =>
        row &&
        /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(row.date) &&
        Number.isSafeInteger(row.amount) &&
        row.amount > 0 &&
        typeof row.description === 'string'
    );
}

export default function useExpenses() {
  const [expenses, setExpenses] = useState(readExpenses);
  useEffect(() => {
    const sync = (event) => {
      if (event.key === null || event.key?.startsWith(prefix))
        setExpenses(readExpenses());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function addExpense(entry) {
    const key =
      prefix +
      (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);
    try {
      window.localStorage.setItem(key, JSON.stringify(entry));
    } catch {
      return false;
    }
    setExpenses((previous) => [...previous, entry]);
    return true;
  }
  return { expenses, addExpense };
}
