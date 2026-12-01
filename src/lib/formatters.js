export function formatCurrency(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeSummary(transactions) {
  let totalIncome = 0;
  let totalExpense = 0;

  for (const tx of transactions) {
    const amt = Number(tx.amount || 0);
    if (tx.transaction_type === 'INCOME') {
      totalIncome += amt;
    } else if (tx.transaction_type === 'EXPENSE') {
      totalExpense += amt;
    }
  }

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    totalCount: transactions.length,
  };
}

export function computeExpenseByCategory(transactions) {
  const map = new Map();

  for (const tx of transactions) {
    if (tx.transaction_type !== 'EXPENSE') continue;
    const name = tx.categories?.category_name || 'Uncategorized';
    map.set(name, (map.get(name) || 0) + Number(tx.amount || 0));
  }

  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
    .sort((a, b) => b.value - a.value);
}

export function computeMonthlyIncomeVsExpense(transactions) {
  const map = new Map();

  for (const tx of transactions) {
    if (!tx.transaction_date) continue;
    const monthKey = tx.transaction_date.slice(0, 7); // YYYY-MM
    if (!map.has(monthKey)) {
      map.set(monthKey, { monthKey, income: 0, expense: 0 });
    }
    const entry = map.get(monthKey);
    const amt = Number(tx.amount || 0);
    if (tx.transaction_type === 'INCOME') {
      entry.income += amt;
    } else if (tx.transaction_type === 'EXPENSE') {
      entry.expense += amt;
    }
  }

  return Array.from(map.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((item) => {
      const [year, month] = item.monthKey.split('-');
      const label = new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-US', {
        month: 'short',
        year: '2-digit',
      });
      return {
        month: label,
        income: Number(item.income.toFixed(2)),
        expense: Number(item.expense.toFixed(2)),
      };
    });
}
