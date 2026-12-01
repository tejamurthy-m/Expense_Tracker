import React from 'react';
import { formatCurrency, formatDate } from '../lib/formatters';

export default function TransactionTable({
  transactions,
  onEdit,
  onDelete,
  showActions = true,
}) {
  if (!transactions || transactions.length === 0) {
    return (
      <div className="empty-state">
        No transactions found matching your criteria.
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Category</th>
            <th>Type</th>
            <th>Amount</th>
            <th>Description</th>
            <th>Date</th>
            {showActions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr key={tx.transaction_id}>
              <td>#{tx.transaction_id}</td>
              <td>{tx.categories?.category_name || 'Unknown'}</td>
              <td>
                <span
                  className={`badge ${
                    tx.transaction_type === 'INCOME' ? 'badge-income' : 'badge-expense'
                  }`}
                >
                  {tx.transaction_type}
                </span>
              </td>
              <td
                className={
                  tx.transaction_type === 'INCOME' ? 'amount-income' : 'amount-expense'
                }
              >
                {tx.transaction_type === 'INCOME' ? '+' : '-'}
                {formatCurrency(tx.amount)}
              </td>
              <td className="desc-cell" title={tx.description || ''}>
                {tx.description || '-'}
              </td>
              <td>{formatDate(tx.transaction_date)}</td>
              {showActions && (
                <td>
                  <button
                    type="button"
                    className="btn btn-edit-ghost"
                    onClick={() => onEdit(tx)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost"
                    onClick={() => onDelete(tx)}
                  >
                    Delete
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
