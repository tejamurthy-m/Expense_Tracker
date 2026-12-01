import React from 'react';
import { formatCurrency } from '../lib/formatters';

export default function SummaryCards({ summary }) {
  return (
    <section className="summary-grid" aria-label="Financial Summary">
      <div className="stat-card">
        <div className="stat-label">Total Income</div>
        <div className="stat-value income">{formatCurrency(summary.totalIncome)}</div>
        <div className="stat-sub">Sum of all income records</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Total Expenses</div>
        <div className="stat-value expense">{formatCurrency(summary.totalExpense)}</div>
        <div className="stat-sub">Sum of all expense records</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Remaining Balance</div>
        <div
          className={`stat-value ${summary.balance >= 0 ? 'income' : 'expense'}`}
        >
          {formatCurrency(summary.balance)}
        </div>
        <div className="stat-sub">Income − Expenses</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Total Transactions</div>
        <div className="stat-value">{summary.totalCount}</div>
        <div className="stat-sub">Records in PostgreSQL</div>
      </div>
    </section>
  );
}
