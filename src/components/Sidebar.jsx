import React from 'react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'categories', label: 'Categories' },
];

export default function Sidebar({ activePage, onNavigate, currentUser, onSignOut }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">₹</div>
        <div className="brand-text">
          <h1>ExpenseTracker</h1>
          <span>Personal Finance</span>
        </div>
      </div>

      <nav className="nav-list" aria-label="Main Navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${activePage === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div>
          <div className="sidebar-user-name">
            {currentUser?.name || 'User'}
          </div>
          <div>{currentUser?.email || ''}</div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-logout"
          onClick={onSignOut}
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
