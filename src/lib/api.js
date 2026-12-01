import { supabase, isSupabaseConfigured } from './supabase';

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Update VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env and restart the dev server.'
    );
  }
  return supabase;
}

export async function fetchCurrentUserProfile(authUser) {
  const client = requireClient();
  if (!authUser) return null;

  const { data, error } = await client
    .from('users')
    .select('user_id, name, email, created_at')
    .eq('user_id', authUser.id)
    .maybeSingle();

  if (error) throw error;
  if (data) return data;

  // Fallback: create profile row if trigger hasn't created one yet
  const fallbackName =
    authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User';

  const { data: created, error: insertErr } = await client
    .from('users')
    .insert([
      {
        user_id: authUser.id,
        name: fallbackName,
        email: authUser.email,
      },
    ])
    .select('user_id, name, email, created_at')
    .single();

  if (insertErr) throw insertErr;
  return created;
}

export async function fetchCategories() {
  const client = requireClient();
  const { data, error } = await client
    .from('categories')
    .select('category_id, category_name, category_type, created_at')
    .order('category_type', { ascending: true })
    .order('category_name', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createCategory({ category_name, category_type }) {
  const client = requireClient();
  const trimmedName = category_name.trim();
  if (!trimmedName) {
    throw new Error('Category name is required.');
  }

  const { data, error } = await client
    .from('categories')
    .insert([{ category_name: trimmedName, category_type }])
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Category "${trimmedName}" already exists for ${category_type}.`);
    }
    throw error;
  }
  return data;
}

export async function deleteCategory(categoryId) {
  const client = requireClient();
  const { error } = await client
    .from('categories')
    .delete()
    .eq('category_id', categoryId);

  if (error) {
    if (error.code === '23503') {
      throw new Error(
        'Cannot remove this category because it is already used by existing transactions.'
      );
    }
    throw error;
  }
}

export async function fetchTransactions(userId, filters = {}) {
  const client = requireClient();
  let query = client
    .from('transactions')
    .select(
      `
      transaction_id,
      user_id,
      category_id,
      amount,
      transaction_type,
      description,
      transaction_date,
      created_at,
      categories!fk_transactions_category (
        category_id,
        category_name,
        category_type
      )
    `
    )
    .eq('user_id', userId)
    .order('transaction_date', { ascending: false })
    .order('transaction_id', { ascending: false });

  if (filters.type && filters.type !== 'ALL') {
    query = query.eq('transaction_type', filters.type);
  }
  if (filters.categoryId && filters.categoryId !== 'ALL') {
    query = query.eq('category_id', Number(filters.categoryId));
  }
  if (filters.exactDate) {
    query = query.eq('transaction_date', filters.exactDate);
  } else {
    if (filters.startDate) {
      query = query.gte('transaction_date', filters.startDate);
    }
    if (filters.endDate) {
      query = query.lte('transaction_date', filters.endDate);
    }
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function createTransaction(userId, payload) {
  const client = requireClient();
  const { data, error } = await client
    .from('transactions')
    .insert([
      {
        user_id: userId,
        category_id: Number(payload.category_id),
        amount: Number(payload.amount),
        transaction_type: payload.transaction_type,
        description: payload.description?.trim() || null,
        transaction_date: payload.transaction_date,
      },
    ])
    .select(
      `
      transaction_id,
      user_id,
      category_id,
      amount,
      transaction_type,
      description,
      transaction_date,
      created_at,
      categories!fk_transactions_category (
        category_id,
        category_name,
        category_type
      )
    `
    )
    .single();

  if (error) throw error;
  return data;
}

export async function updateTransaction(userId, transactionId, payload) {
  const client = requireClient();
  const { data, error } = await client
    .from('transactions')
    .update({
      category_id: Number(payload.category_id),
      amount: Number(payload.amount),
      transaction_type: payload.transaction_type,
      description: payload.description?.trim() || null,
      transaction_date: payload.transaction_date,
    })
    .eq('transaction_id', transactionId)
    .eq('user_id', userId)
    .select(
      `
      transaction_id,
      user_id,
      category_id,
      amount,
      transaction_type,
      description,
      transaction_date,
      created_at,
      categories!fk_transactions_category (
        category_id,
        category_name,
        category_type
      )
    `
    )
    .single();

  if (error) throw error;
  return data;
}

export async function deleteTransaction(userId, transactionId) {
  const client = requireClient();
  const { error } = await client
    .from('transactions')
    .delete()
    .eq('transaction_id', transactionId)
    .eq('user_id', userId);

  if (error) throw error;
}
