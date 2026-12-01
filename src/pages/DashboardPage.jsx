import React, { useMemo } from 'react';
import SummaryCards from '../components/SummaryCards';
import { ExpensePieChart, MonthlyBarChart } from '../components/Charts';
import TransactionTable from '../components/TransactionTable';
import {
  computeSummary,
  computeExpenseByCategory,
  computeMonthlyIncomeVsExpense,
} from '../lib/formatters';

export default function DashboardPage({
  transactions,
  onEdit,
  onDelete,
  onViewAll,
}) {
  const summary = useMemo(() => computeSummary(transactions), [transactions]);
  const expenseByCategory = useMemo(
    () => computeExpenseByCategory(transactions),
    [transactions]
  );
  const monthlyData = useMemo(
    () => computeMonthlyIncomeVsExpense(transactions),
    [transactions]
  );
  const recentTransactions = useMemo(
    () => transactions.slice(0, 5),
    [transactions]
  );

  return (
    <div>
      <SummaryCards summary={summary} />

      <div className="charts-grid">
        <div className="panel">
          <div className="panel-header">
            <h3>Expense Breakdown by Category</h3>
            <span>GROUP BY category_name</span>
          </div>
          <ExpensePieChart data={expenseByCategory} />
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>Monthly Income vs Expense</h3>
            <span>Aggregated by month</span>
          </div>
          <MonthlyBarChart data={monthlyData} />
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3>Recent Transactions</h3>
          <button type="button" className="btn btn-secondary" onClick={onViewAll}>
            View All Transactions
          </button>
        </div>
        <TransactionTable
          transactions={recentTransactions}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}
