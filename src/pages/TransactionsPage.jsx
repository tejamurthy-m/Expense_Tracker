import React from 'react';
import TransactionTable from '../components/TransactionTable';

export default function TransactionsPage({
  transactions,
  categories,
  filters,
  onFilterChange,
  onClearFilters,
  onEdit,
  onDelete,
  loading,
}) {
  const filteredCategories =
    filters.type === 'ALL'
      ? categories
      : categories.filter((c) => c.category_type === filters.type);

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <h3>Filter Transactions</h3>
          <span>PostgreSQL WHERE + ORDER BY</span>
        </div>

        <div className="filters-bar">
          <div className="form-group">
            <label htmlFor="filter-type">Type</label>
            <select
              id="filter-type"
              className="form-control"
              value={filters.type}
              onChange={(e) =>
                onFilterChange({
                  ...filters,
                  type: e.target.value,
                  categoryId: 'ALL',
                })
              }
            >
              <option value="ALL">All Types</option>
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="form-control"
              value={filters.categoryId}
              onChange={(e) =>
                onFilterChange({ ...filters, categoryId: e.target.value })
              }
            >
              <option value="ALL">All Categories</option>
              {filteredCategories.map((cat) => (
                <option key={cat.category_id} value={cat.category_id}>
                  {cat.category_name} ({cat.category_type})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-exact-date">Specific Date</label>
            <input
              id="filter-exact-date"
              type="date"
              className="form-control"
              value={filters.exactDate}
              onChange={(e) =>
                onFilterChange({
                  ...filters,
                  exactDate: e.target.value,
                  startDate: '',
                  endDate: '',
                })
              }
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-start-date">From Date</label>
            <input
              id="filter-start-date"
              type="date"
              className="form-control"
              value={filters.startDate}
              disabled={Boolean(filters.exactDate)}
              onChange={(e) =>
                onFilterChange({ ...filters, startDate: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-end-date">To Date</label>
            <input
              id="filter-end-date"
              type="date"
              className="form-control"
              value={filters.endDate}
              disabled={Boolean(filters.exactDate)}
              onChange={(e) =>
                onFilterChange({ ...filters, endDate: e.target.value })
              }
            />
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClearFilters}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3>All Transactions ({transactions.length})</h3>
          <span>{loading ? 'Refreshing...' : 'Live PostgreSQL Data'}</span>
        </div>
        <TransactionTable
          transactions={transactions}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}
