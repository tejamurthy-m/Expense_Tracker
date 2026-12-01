import React, { useState } from 'react';

export default function CategoriesPage({
  categories,
  onAddCategory,
  onDeleteCategory,
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState('EXPENSE');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const expenseCategories = categories.filter(
    (c) => c.category_type === 'EXPENSE'
  );
  const incomeCategories = categories.filter(
    (c) => c.category_type === 'INCOME'
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Please enter a category name.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddCategory({ category_name: name.trim(), category_type: type });
      setSuccess(`Added "${name.trim()}" under ${type} categories.`);
      setName('');
    } catch (err) {
      setError(err.message || 'Could not add category.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(cat) {
    setError('');
    setSuccess('');
    const ok = window.confirm(
      `Remove category "${cat.category_name}" (${cat.category_type})?`
    );
    if (!ok) return;

    try {
      await onDeleteCategory(cat.category_id);
      setSuccess(`Removed "${cat.category_name}" category.`);
    } catch (err) {
      setError(err.message || 'Could not remove category.');
    }
  }

  return (
    <div className="categories-layout">
      <div className="panel">
        <div className="panel-header">
          <h3>Add Custom Category</h3>
        </div>

        {error && <div className="banner banner-error">{error}</div>}
        {success && <div className="banner banner-success">{success}</div>}

        <form onSubmit={handleSubmit} className="modal-body" style={{ padding: 0 }}>
          <div className="form-group">
            <label htmlFor="cat-name">Category Name *</label>
            <input
              id="cat-name"
              type="text"
              className="form-control"
              placeholder="e.g. Hostel Rent"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="cat-type">Category Type *</label>
            <select
              id="cat-type"
              className="form-control"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="EXPENSE">EXPENSE</option>
              <option value="INCOME">INCOME</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add Category'}
          </button>
        </form>
      </div>

      <div className="category-groups">
        <div className="panel">
          <div className="panel-header">
            <h3>Expense Categories</h3>
            <span className="badge badge-expense">{expenseCategories.length}</span>
          </div>
          <div className="category-chip-list">
            {expenseCategories.map((cat) => (
              <span key={cat.category_id} className="category-chip">
                <span>{cat.category_name}</span>
                <button
                  type="button"
                  className="category-remove-btn"
                  onClick={() => handleRemove(cat)}
                  title={`Remove ${cat.category_name}`}
                  aria-label={`Remove ${cat.category_name}`}
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>Income Categories</h3>
            <span className="badge badge-income">{incomeCategories.length}</span>
          </div>
          <div className="category-chip-list">
            {incomeCategories.map((cat) => (
              <span key={cat.category_id} className="category-chip">
                <span>{cat.category_name}</span>
                <button
                  type="button"
                  className="category-remove-btn"
                  onClick={() => handleRemove(cat)}
                  title={`Remove ${cat.category_name}`}
                  aria-label={`Remove ${cat.category_name}`}
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
