-- ============================================================================
-- Personal Expense Tracker - PostgreSQL / Supabase Database Script
-- 2nd-Year Engineering DBMS Semester-End Project
-- ============================================================================
-- Run this entire script in the Supabase SQL Editor.
-- It creates tables, constraints, indexes, triggers, RLS policies,
-- default categories, a seeded demo user, sample transactions,
-- and includes DBMS demonstration queries at the bottom.
-- ============================================================================

-- Enable UUID generation extension (usually enabled by default in Supabase)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. DROP EXISTING TABLES (for clean re-runs during development/demo)
-- ============================================================================
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- 2. TABLE CREATION
-- ============================================================================

-- Table 1: users
-- Stores application user profiles. For this college project, one demo user
-- is seeded to demonstrate foreign keys and user-scoped data without auth.
CREATE TABLE users (
    user_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(255) NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 2: categories
-- Stores income and expense categories.
-- Note: (category_id, category_type) is also declared UNIQUE so that
-- transactions can reference both columns via a composite foreign key,
-- guaranteeing at the database level that a transaction's type matches
-- its category's type!
CREATE TABLE categories (
    category_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_name VARCHAR(80) NOT NULL,
    category_type VARCHAR(10) NOT NULL CHECK (category_type IN ('INCOME', 'EXPENSE')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Prevent duplicate category names for the same category type
    CONSTRAINT uq_category_name_type UNIQUE (category_name, category_type),
    -- Supports composite FK from transactions(category_id, transaction_type)
    CONSTRAINT uq_category_id_type UNIQUE (category_id, category_type)
);

-- Table 3: transactions
-- Stores every income and expense record for a user.
CREATE TABLE transactions (
    transaction_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id          UUID NOT NULL,
    category_id      BIGINT NOT NULL,
    amount           NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    transaction_type VARCHAR(10) NOT NULL CHECK (transaction_type IN ('INCOME', 'EXPENSE')),
    description      TEXT,
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Referential integrity:
    -- Deleting a user cascades to delete their transactions.
    CONSTRAINT fk_transactions_user
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    -- Deleting a category is restricted if transactions still reference it.
    CONSTRAINT fk_transactions_category
        FOREIGN KEY (category_id)
        REFERENCES categories (category_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    -- Composite Foreign Key: prevents invalid category + transaction_type
    -- combinations (e.g., assigning an INCOME category to an EXPENSE transaction).
    CONSTRAINT fk_transactions_category_type_match
        FOREIGN KEY (category_id, transaction_type)
        REFERENCES categories (category_id, category_type)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

-- ============================================================================
-- 3. INDEXES (for faster filtering, joins, and analytics queries)
-- ============================================================================
CREATE INDEX idx_transactions_user_id ON transactions (user_id);
CREATE INDEX idx_transactions_category_id ON transactions (category_id);
CREATE INDEX idx_transactions_date ON transactions (transaction_date DESC);
CREATE INDEX idx_transactions_type ON transactions (transaction_type);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES FOR MULTI-USER AUTH
-- ============================================================================
-- Each signed-in user (via Supabase Auth) can only view and manage their own
-- profile and transactions using auth.uid() = user_id.

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Grant table and sequence privileges to Supabase API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON users TO authenticated;
GRANT SELECT, INSERT, DELETE ON categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON transactions TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Users: each user can read, insert, and update only their own row
CREATE POLICY "users_select_own"
    ON users
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "users_insert_own"
    ON users
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "users_update_own"
    ON users
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Categories: authenticated users can view all categories and add new ones
CREATE POLICY "categories_select_all"
    ON categories
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "categories_insert_auth"
    ON categories
    FOR INSERT
    TO authenticated
    WITH CHECK (category_type IN ('INCOME', 'EXPENSE'));

CREATE POLICY "categories_delete_auth"
    ON categories
    FOR DELETE
    TO authenticated
    USING (true);

-- Transactions: strict per-user isolation via auth.uid()
CREATE POLICY "transactions_select_own"
    ON transactions
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "transactions_insert_own"
    ON transactions
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "transactions_update_own"
    ON transactions
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "transactions_delete_own"
    ON transactions
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- ============================================================================
-- 4B. TRIGGER: AUTO-CREATE PUBLIC.USERS ROW ON SUPABASE AUTH SIGNUP
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.users (user_id, name, email)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
        NEW.email
    )
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 5. SEED DATA: DEMO USER, DEFAULT CATEGORIES & SAMPLE TRANSACTIONS
-- ============================================================================

-- Seed one demo user with a fixed UUID so the frontend can reference it cleanly
INSERT INTO users (user_id, name, email)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'Aarav Sharma (Demo Student)',
    'demo.student@college.edu'
);

-- Default Expense Categories
INSERT INTO categories (category_name, category_type) VALUES
    ('Food', 'EXPENSE'),
    ('Transport', 'EXPENSE'),
    ('Shopping', 'EXPENSE'),
    ('Education', 'EXPENSE'),
    ('Entertainment', 'EXPENSE'),
    ('Bills', 'EXPENSE'),
    ('Healthcare', 'EXPENSE'),
    ('Other', 'EXPENSE');

-- Default Income Categories
INSERT INTO categories (category_name, category_type) VALUES
    ('Salary', 'INCOME'),
    ('Freelance', 'INCOME'),
    ('Scholarship', 'INCOME'),
    ('Gift', 'INCOME'),
    ('Other', 'INCOME');

-- Sample Transactions across multiple months for Dashboard & Analytics
INSERT INTO transactions (user_id, category_id, amount, transaction_type, description, transaction_date)
VALUES
    -- Month 1 (3 months ago)
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Scholarship' AND category_type = 'INCOME'), 15000.00, 'INCOME', 'Semester merit scholarship credit', CURRENT_DATE - INTERVAL '85 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Education' AND category_type = 'EXPENSE'), 4200.00, 'EXPENSE', 'DBMS & Algorithms textbooks', CURRENT_DATE - INTERVAL '80 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Food' AND category_type = 'EXPENSE'), 1850.00, 'EXPENSE', 'Monthly mess & canteen meals', CURRENT_DATE - INTERVAL '75 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Transport' AND category_type = 'EXPENSE'), 650.00, 'EXPENSE', 'Metro & bus pass', CURRENT_DATE - INTERVAL '70 days'),

    -- Month 2 (2 months ago)
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Freelance' AND category_type = 'INCOME'), 8500.00, 'INCOME', 'Built static website for local cafe', CURRENT_DATE - INTERVAL '52 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Bills' AND category_type = 'EXPENSE'), 1299.00, 'EXPENSE', 'Wi-Fi & mobile recharge', CURRENT_DATE - INTERVAL '48 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Shopping' AND category_type = 'EXPENSE'), 2400.00, 'EXPENSE', 'Backpack and stationery', CURRENT_DATE - INTERVAL '44 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Entertainment' AND category_type = 'EXPENSE'), 780.00, 'EXPENSE', 'Movie & snacks with friends', CURRENT_DATE - INTERVAL '38 days'),

    -- Month 3 (last month / current month)
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Salary' AND category_type = 'INCOME'), 12000.00, 'INCOME', 'Part-time lab assistant stipend', CURRENT_DATE - INTERVAL '22 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Gift' AND category_type = 'INCOME'), 2500.00, 'INCOME', 'Birthday gift from parents', CURRENT_DATE - INTERVAL '18 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Food' AND category_type = 'EXPENSE'), 2150.00, 'EXPENSE', 'Groceries and coffee', CURRENT_DATE - INTERVAL '14 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Healthcare' AND category_type = 'EXPENSE'), 950.00, 'EXPENSE', 'Pharmacy & health checkup', CURRENT_DATE - INTERVAL '10 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Transport' AND category_type = 'EXPENSE'), 480.00, 'EXPENSE', 'Cab fare to hackathon', CURRENT_DATE - INTERVAL '5 days'),
    ('11111111-1111-1111-1111-111111111111', (SELECT category_id FROM categories WHERE category_name = 'Education' AND category_type = 'EXPENSE'), 1499.00, 'EXPENSE', 'Online PostgreSQL course', CURRENT_DATE - INTERVAL '2 days');

-- ============================================================================
-- 6. DBMS DEMONSTRATION QUERIES (For Viva & Testing in SQL Editor)
-- ============================================================================

-- 1) SELECT with WHERE and ORDER BY: Fetch all expenses above 1000 sorted by date
SELECT transaction_id, amount, description, transaction_date
FROM transactions
WHERE transaction_type = 'EXPENSE' AND amount > 1000
ORDER BY transaction_date DESC;

-- 2) INSERT: Add a new expense transaction
-- INSERT INTO transactions (user_id, category_id, amount, transaction_type, description, transaction_date)
-- VALUES ('11111111-1111-1111-1111-111111111111', 1, 250.00, 'EXPENSE', 'Lunch at cafeteria', CURRENT_DATE);

-- 3) UPDATE: Modify an existing transaction's amount and description
-- UPDATE transactions
-- SET amount = 300.00, description = 'Lunch and juice at cafeteria'
-- WHERE transaction_id = 1;

-- 4) DELETE: Remove a specific transaction
-- DELETE FROM transactions
-- WHERE transaction_id = 999;

-- 5) INNER JOIN: Show transactions with user name and category name
SELECT
    t.transaction_id,
    u.name AS user_name,
    c.category_name,
    t.transaction_type,
    t.amount,
    t.description,
    t.transaction_date
FROM transactions t
INNER JOIN users u ON t.user_id = u.user_id
INNER JOIN categories c ON t.category_id = c.category_id
ORDER BY t.transaction_date DESC;

-- 6) LEFT JOIN: List ALL categories and their total spent (including categories with 0 transactions)
SELECT
    c.category_id,
    c.category_name,
    c.category_type,
    COALESCE(SUM(t.amount), 0) AS total_amount,
    COUNT(t.transaction_id) AS transaction_count
FROM categories c
LEFT JOIN transactions t ON c.category_id = t.category_id
GROUP BY c.category_id, c.category_name, c.category_type
ORDER BY c.category_type, total_amount DESC;

-- 7) Aggregate Functions (SUM, COUNT) & Balance Calculation
SELECT
    COALESCE(SUM(CASE WHEN transaction_type = 'INCOME' THEN amount ELSE 0 END), 0) AS total_income,
    COALESCE(SUM(CASE WHEN transaction_type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS total_expense,
    COALESCE(SUM(CASE WHEN transaction_type = 'INCOME' THEN amount ELSE -amount END), 0) AS remaining_balance,
    COUNT(*) AS total_transactions
FROM transactions
WHERE user_id = '11111111-1111-1111-1111-111111111111';

-- 8) GROUP BY + HAVING: Expense categories where total spending exceeds 1500
SELECT
    c.category_name,
    COUNT(t.transaction_id) AS num_transactions,
    SUM(t.amount) AS total_spent
FROM transactions t
INNER JOIN categories c ON t.category_id = c.category_id
WHERE t.transaction_type = 'EXPENSE'
GROUP BY c.category_name
HAVING SUM(t.amount) > 1500
ORDER BY total_spent DESC;

-- 9) Date-based filtering & Monthly Summary (for Bar Chart)
SELECT
    TO_CHAR(transaction_date, 'YYYY-MM') AS month,
    COALESCE(SUM(CASE WHEN transaction_type = 'INCOME' THEN amount ELSE 0 END), 0) AS income,
    COALESCE(SUM(CASE WHEN transaction_type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS expense
FROM transactions
WHERE transaction_date >= CURRENT_DATE - INTERVAL '6 months'
GROUP BY TO_CHAR(transaction_date, 'YYYY-MM')
ORDER BY month ASC;
