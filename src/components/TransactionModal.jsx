import React, { useEffect, useMemo, useState } from 'react';
import { getTodayISO } from '../lib/formatters';

export default function TransactionModal({
  isOpen,
  onClose,
  onSave,
  categories,
  editingTransaction,
}) {
  const [transactionType, setTransactionType] = useState('EXPENSE');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [transactionDate, setTransactionDate] = useState(getTodayISO());
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredCategories = useMemo(
    () => categories.filter((cat) => cat.category_type === transactionType),
    [categories, transactionType]
  );

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    if (editingTransaction) {
      setTransactionType(editingTransaction.transaction_type);
      setAmount(String(editingTransaction.amount));
      setCategoryId(String(editingTransaction.category_id));
      setDescription(editingTransaction.description || '');
      setTransactionDate(editingTransaction.transaction_date || getTodayISO());
    } else {
      setTransactionType('EXPENSE');
      setAmount('');
      const firstExpense = categories.find((c) => c.category_type === 'EXPENSE');
      setCategoryId(firstExpense ? String(firstExpense.category_id) : '');
      setDescription('');
      setTransactionDate(getTodayISO());
    }
  }, [isOpen, editingTransaction, categories]);

  // Keep selected category in sync with transaction type
  useEffect(() => {
    if (!isOpen) return;
    const stillValid = filteredCategories.some(
      (c) => String(c.category_id) === String(categoryId)
    );
    if (!stillValid) {
      setCategoryId(
        filteredCategories.length > 0 ? String(filteredCategories[0].category_id) : ''
      );
    }
  }, [transactionType, filteredCategories, categoryId, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const parsedAmount = Number(amount);
    if (!amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive amount greater than 0.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }
    if (!transactionDate) {
      setError('Please select a transaction date.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        transaction_type: transactionType,
        amount: parsedAmount.toFixed(2),
        category_id: Number(categoryId),
        description,
        transaction_date: transactionDate,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save transaction.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h3>{editingTransaction ? 'Edit Transaction' : 'Add Transaction'}</h3>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="banner banner-error">{error}</div>}

            <div className="form-group">
              <label>Transaction Type *</label>
              <div className="type-toggle">
                <button
                  type="button"
                  className={`type-btn ${
                    transactionType === 'EXPENSE' ? 'active-expense' : ''
                  }`}
                  onClick={() => setTransactionType('EXPENSE')}
                >
                  Expense
                </button>
                <button
                  type="button"
                  className={`type-btn ${
                    transactionType === 'INCOME' ? 'active-income' : ''
                  }`}
                  onClick={() => setTransactionType('INCOME')}
                >
                  Income
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="tx-amount">Amount (₹) *</label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                className="form-control"
                placeholder="e.g. 450.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="tx-category">Category *</label>
              <select
                id="tx-category"
                className="form-control"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
              >
                {filteredCategories.length === 0 ? (
                  <option value="">No categories available</option>
                ) : (
                  filteredCategories.map((cat) => (
                    <option key={cat.category_id} value={cat.category_id}>
                      {cat.category_name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="tx-date">Date *</label>
              <input
                id="tx-date"
                type="date"
                className="form-control"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="tx-description">Description</label>
              <input
                id="tx-description"
                type="text"
                className="form-control"
                placeholder="Optional note (e.g. Lunch at canteen)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : editingTransaction
                  ? 'Update Transaction'
                  : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
