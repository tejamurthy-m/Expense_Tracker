import React, { useMemo } from 'react';
import { ExpensePieChart, MonthlyBarChart } from '../components/Charts';
import {
  computeExpenseByCategory,
  computeMonthlyIncomeVsExpense,
  formatCurrency,
} from '../lib/formatters';

export default function AnalyticsPage({ transactions }) {
  const expenseByCategory = useMemo(
    () => computeExpenseByCategory(transactions),
    [transactions]
  );
  const monthlyData = useMemo(
    () => computeMonthlyIncomeVsExpense(transactions),
    [transactions]
  );

  const categoryTotals = useMemo(() => {
    const map = new Map();
    for (const tx of transactions) {
      const key = `${tx.transaction_type}::${tx.categories?.category_name || 'Other'}`;
      if (!map.has(key)) {
        map.set(key, {
          name: tx.categories?.category_name || 'Other',
          type: tx.transaction_type,
          count: 0,
          total: 0,
        });
      }
      const item = map.get(key);
      item.count += 1;
      item.total += Number(tx.amount || 0);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [transactions]);

  return (
    <div>
      <div className="charts-grid">
        <div className="panel">
          <div className="panel-header">
            <h3>Expense Distribution</h3>
            <span>Pie Chart by Category</span>
          </div>
          <ExpensePieChart data={expenseByCategory} />
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>Monthly Income vs Expense</h3>
            <span>Bar Chart Comparison</span>
          </div>
          <MonthlyBarChart data={monthlyData} />
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3>Category-Wise Aggregation</h3>
          <span>Demonstrates SQL GROUP BY, SUM, COUNT</span>
        </div>
        {categoryTotals.length === 0 ? (
          <div className="empty-state">No data to aggregate yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Transactions</th>
                  <th>Total Amount</th>
                </tr>
              </thead>
              <tbody>
                {categoryTotals.map((row) => (
                  <tr key={`${row.type}-${row.name}`}>
                    <td>{row.name}</td>
                    <td>
                      <span
                        className={`badge ${
                          row.type === 'INCOME' ? 'badge-income' : 'badge-expense'
                        }`}
                      >
                        {row.type}
                      </span>
                    </td>
                    <td>{row.count}</td>
                    <td
                      className={
                        row.type === 'INCOME' ? 'amount-income' : 'amount-expense'
                      }
                    >
                      {formatCurrency(row.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
