import React, { useCallback, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import TransactionModal from './components/TransactionModal';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import CategoriesPage from './pages/CategoriesPage';
import LoginPage from './pages/LoginPage';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import {
  fetchCurrentUserProfile,
  fetchCategories,
  createCategory,
  deleteCategory,
  fetchTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from './lib/api';

const PAGE_TITLES = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of your income, expenses, and recent activity',
  },
  transactions: {
    title: 'Transactions',
    subtitle: 'Search, filter, edit, and delete your records',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Visual breakdown using SQL aggregations',
  },
  categories: {
    title: 'Categories',
    subtitle: 'Manage income and expense categories',
  },
};

const INITIAL_FILTERS = {
  type: 'ALL',
  categoryId: 'ALL',
  exactDate: '',
  startDate: '',
  endDate: '',
};

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [activePage, setActivePage] = useState('dashboard');
  const [currentUser, setCurrentUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [allTransactions, setAllTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const showBanner = useCallback((type, text) => {
    setBanner({ type, text });
    setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      if (!nextSession) {
        setCurrentUser(null);
        setAllTransactions([]);
        setFilteredTransactions([]);
        setActivePage('dashboard');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;

  const loadBaseData = useCallback(async () => {
    if (!isSupabaseConfigured || !session?.user) return;
    setLoading(true);
    try {
      const [profile, cats, txs] = await Promise.all([
        fetchCurrentUserProfile(session.user),
        fetchCategories(),
        fetchTransactions(session.user.id),
      ]);
      setCurrentUser(profile);
      setCategories(cats);
      setAllTransactions(txs);
    } catch (err) {
      showBanner('error', err.message || 'Failed to load data from Supabase.');
    } finally {
      setLoading(false);
    }
  }, [session, showBanner]);

  const loadFilteredTransactions = useCallback(async () => {
    if (!isSupabaseConfigured || !userId) return;
    setLoading(true);
    try {
      const txs = await fetchTransactions(userId, filters);
      setFilteredTransactions(txs);
    } catch (err) {
      showBanner('error', err.message || 'Failed to filter transactions.');
    } finally {
      setLoading(false);
    }
  }, [userId, filters, showBanner]);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    loadFilteredTransactions();
  }, [loadFilteredTransactions]);

  async function handleSaveTransaction(payload) {
    if (!userId) return;
    if (editingTransaction) {
      await updateTransaction(userId, editingTransaction.transaction_id, payload);
      showBanner('success', 'Transaction updated in PostgreSQL.');
    } else {
      await createTransaction(userId, payload);
      showBanner('success', 'Transaction saved to PostgreSQL.');
    }
    await Promise.all([loadBaseData(), loadFilteredTransactions()]);
  }

  async function handleDeleteTransaction(tx) {
    if (!userId) return;
    const ok = window.confirm(
      `Delete transaction #${tx.transaction_id} (${tx.categories?.category_name || tx.transaction_type})?`
    );
    if (!ok) return;

    try {
      await deleteTransaction(userId, tx.transaction_id);
      showBanner('success', `Transaction #${tx.transaction_id} deleted.`);
      await Promise.all([loadBaseData(), loadFilteredTransactions()]);
    } catch (err) {
      showBanner('error', err.message || 'Failed to delete transaction.');
    }
  }

  async function handleAddCategory(payload) {
    await createCategory(payload);
    const cats = await fetchCategories();
    setCategories(cats);
  }

  async function handleDeleteCategory(categoryId) {
    await deleteCategory(categoryId);
    const cats = await fetchCategories();
    setCategories(cats);
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  function openAddModal() {
    setEditingTransaction(null);
    setModalOpen(true);
  }

  function openEditModal(tx) {
    setEditingTransaction(tx);
    setModalOpen(true);
  }

  if (authLoading) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          Loading...
        </div>
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  const pageMeta = PAGE_TITLES[activePage];

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        currentUser={currentUser}
        onSignOut={handleSignOut}
      />

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <h2>{pageMeta.title}</h2>
            <p>{pageMeta.subtitle}</p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAddModal}
            disabled={!isSupabaseConfigured}
          >
            + Add Transaction
          </button>
        </header>

        <div className="content-container">
          {banner && (
            <div
              className={`banner ${
                banner.type === 'error' ? 'banner-error' : 'banner-success'
              }`}
            >
              {banner.text}
            </div>
          )}

          {activePage === 'dashboard' && (
            <DashboardPage
              transactions={allTransactions}
              onEdit={openEditModal}
              onDelete={handleDeleteTransaction}
              onViewAll={() => setActivePage('transactions')}
            />
          )}

          {activePage === 'transactions' && (
            <TransactionsPage
              transactions={filteredTransactions}
              categories={categories}
              filters={filters}
              onFilterChange={setFilters}
              onClearFilters={() => setFilters(INITIAL_FILTERS)}
              onEdit={openEditModal}
              onDelete={handleDeleteTransaction}
              loading={loading}
            />
          )}

          {activePage === 'analytics' && (
            <AnalyticsPage transactions={allTransactions} />
          )}

          {activePage === 'categories' && (
            <CategoriesPage
              categories={categories}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          )}
        </div>
      </main>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTransaction}
        categories={categories}
        editingTransaction={editingTransaction}
      />
    </div>
  );
}
