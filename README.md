# Personal Expense Tracker — DBMS Semester-End Project

A simple, beginner-friendly, full-stack **Personal Expense Tracker** built with **React + Vite + Recharts** on the frontend and **Supabase (PostgreSQL)** directly as the database and backend service.

---

## 1. Project Structure

```text
expense-tracker/
├── public/
├── src/
│   ├── components/
│   │   ├── Charts.jsx
│   │   ├── Sidebar.jsx
│   │   ├── SummaryCards.jsx
│   │   ├── TransactionModal.jsx
│   │   └── TransactionTable.jsx
│   ├── pages/
│   │   ├── AnalyticsPage.jsx
│   │   ├── CategoriesPage.jsx
│   │   ├── DashboardPage.jsx
│   │   └── TransactionsPage.jsx
│   ├── lib/
│   │   ├── api.js
│   │   ├── formatters.js
│   │   └── supabase.js
│   ├── styles/
│   │   └── index.css
│   ├── App.jsx
│   └── main.jsx
├── database/
│   ├── expense_tracker.sql
│   └── er_diagram_chen.svg
├── .env
├── .env.example
├── package.json
└── README.md
```

---

## 2. Supabase & Local Setup Instructions

### Step 1: Create a Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and sign in.
2. Click **New Project**, choose an organization, name it `expense-tracker`, set a strong database password, and select a region.
3. Wait for the PostgreSQL database to finish provisioning.

### Step 2: Run the SQL Script
1. In your Supabase dashboard, open **SQL Editor** from the left sidebar.
2. Copy the entire contents of [`database/expense_tracker.sql`](database/expense_tracker.sql).
3. Paste it into a new query and click **Run**.
4. Verify in **Table Editor** that `users`, `categories`, and `transactions` exist and contain the seeded demo user, default categories, and sample transactions.

### Step 3: Configure Environment Variables
1. In Supabase, go to **Project Settings → API** (or **Data API** / **API Keys**).
2. Copy your **Project URL** and **anon / publishable key** (never use the `service_role` key in frontend code).
3. Open `.env` in `expense-tracker/` and update:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_anon_key
```

### Step 4: Run the Application Locally
```bash
cd expense-tracker
npm install
npm run dev
```
Open the local URL printed by Vite (usually `http://localhost:5173`).

---

## 3. Database Design & Table Explanations

### Table 1: `users`
Stores user account details. For this college demonstration (without authentication), a single demo user (`11111111-1111-1111-1111-111111111111`) is seeded.
- `user_id` (`UUID`, **PK**, `DEFAULT gen_random_uuid()`)
- `name` (`VARCHAR(100)`, `NOT NULL`)
- `email` (`VARCHAR(255)`, `UNIQUE NOT NULL`)
- `created_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`)

### Table 2: `categories`
Stores income and expense categories separately from transactions so category names are never duplicated as free-text strings.
- `category_id` (`BIGINT`, **PK**, `GENERATED ALWAYS AS IDENTITY`)
- `category_name` (`VARCHAR(80)`, `NOT NULL`)
- `category_type` (`VARCHAR(10)`, `CHECK (category_type IN ('INCOME', 'EXPENSE'))`)
- `created_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`)
- **Constraints:** `UNIQUE (category_name, category_type)` prevents duplicate category names within the same type; `UNIQUE (category_id, category_type)` supports the composite foreign key from `transactions`.

### Table 3: `transactions`
Stores every income and expense record.
- `transaction_id` (`BIGINT`, **PK**, `GENERATED ALWAYS AS IDENTITY`)
- `user_id` (`UUID`, **FK** → `users(user_id)`, `ON DELETE CASCADE`)
- `category_id` (`BIGINT`, **FK** → `categories(category_id)`, `ON DELETE RESTRICT`)
- `amount` (`NUMERIC(10, 2)`, `NOT NULL`, `CHECK (amount > 0)`)
- `transaction_type` (`VARCHAR(10)`, `CHECK (transaction_type IN ('INCOME', 'EXPENSE'))`)
- `description` (`TEXT`)
- `transaction_date` (`DATE`, `NOT NULL`, `DEFAULT CURRENT_DATE`)
- `created_at` (`TIMESTAMPTZ`, `DEFAULT NOW()`)
- **Composite FK:** `(category_id, transaction_type)` → `categories(category_id, category_type)` guarantees at the database level that an `EXPENSE` transaction cannot be assigned an `INCOME` category (and vice versa).

### Security Note (RLS)
Row Level Security (RLS) is enabled on all three tables. Policies allow `anon` access **only** to the seeded demo user (`11111111-1111-1111-1111-111111111111`). This keeps the demo functional without login while preventing arbitrary user rows from being exposed. **Not suitable for real production financial data** (production apps should use Supabase Auth with `auth.uid()`).

---

## 4. Chen Notation ER Diagram

Open [`database/er_diagram_chen.svg`](database/er_diagram_chen.svg) in any browser or markdown viewer for the full diagram:
- **Strong Entities (Rectangles):** `USERS`, `TRANSACTIONS`, `CATEGORIES`
- **Relationships (Diamonds):** `RECORDS` (`USERS` 1 : N `TRANSACTIONS`), `BELONGS TO` (`TRANSACTIONS` N : 1 `CATEGORIES`)
- **Attributes (Ovals):** All column attributes connected to their entities
- **Primary Keys (Underlined):** `user_id`, `transaction_id`, `category_id`

---

## 5. Relational Schema

```text
USERS(user_id [PK], name, email [UQ], created_at)

CATEGORIES(category_id [PK], category_name, category_type, created_at)
  - UNIQUE(category_name, category_type)
  - UNIQUE(category_id, category_type)

TRANSACTIONS(transaction_id [PK], user_id [FK -> USERS], category_id [FK -> CATEGORIES],
             amount, transaction_type, description, transaction_date, created_at)
  - COMPOSITE FK(category_id, transaction_type) -> CATEGORIES(category_id, category_type)
```

---

## 6. Normalization Explanation (Up to 3NF)

1. **First Normal Form (1NF):**
   - Every column holds atomic (single) values (e.g., `amount`, `transaction_date`, `category_name`).
   - There are no repeating groups or comma-separated lists of categories/transactions in a single row.
   - Each table has a well-defined Primary Key.

2. **Second Normal Form (2NF):**
   - All tables are in 1NF, and each table uses a single-column surrogate primary key (`user_id`, `category_id`, `transaction_id`).
   - Therefore, no non-key attribute can depend on only part of a primary key (zero partial dependencies).

3. **Third Normal Form (3NF):**
   - All tables are in 2NF, and there are no transitive dependencies (non-key attributes depending on other non-key attributes).
   - For example, `category_name` is stored only in `categories`, not repeated in `transactions`. `transactions` only references `category_id`. If a category is renamed, it updates in one place with zero update anomalies.

---

## 7. Important SQL Queries Demonstrated

All of these are included in [`database/expense_tracker.sql`](database/expense_tracker.sql):

- **WHERE & ORDER BY:** Filter transactions by type/amount and sort by `transaction_date DESC`.
- **INNER JOIN:** Join `transactions`, `users`, and `categories` to display human-readable names.
- **LEFT JOIN:** List all categories alongside `COALESCE(SUM(t.amount), 0)` so unused categories still appear with `0`.
- **Aggregate Functions (`SUM`, `COUNT`):** Compute `total_income`, `total_expense`, and `remaining_balance = total_income - total_expense`.
- **GROUP BY & HAVING:** Group expenses by category and use `HAVING SUM(t.amount) > 1500` to find high-spending categories.
- **Date-Based Filtering:** Filter by `transaction_date >= CURRENT_DATE - INTERVAL '6 months'` and group by `TO_CHAR(transaction_date, 'YYYY-MM')` for the monthly bar chart.

---

## 8. DBMS Viva Questions & Answers

1. **Why did you normalize the database into 3 tables instead of 1 table?**
   > Storing user email and category names inside every transaction row causes data redundancy and update/insertion/deletion anomalies. Separating `users`, `categories`, and `transactions` achieves 3NF.

2. **What is the difference between a Primary Key and a Foreign Key?**
   > A Primary Key uniquely identifies each row in a table (`transaction_id` in `transactions`), cannot be `NULL`, and enforces entity integrity. A Foreign Key (`category_id` in `transactions`) references a Primary Key in another table to enforce referential integrity.

3. **Why did you use `ON DELETE RESTRICT` on `categories` and `ON DELETE CASCADE` on `users`?**
   > If a user is deleted, their personal transactions have no meaning, so `CASCADE` cleans them up. If someone tries to delete a category that is still used by existing transactions, `RESTRICT` blocks it so historical financial records aren't orphaned or lost.

4. **How do you prevent an `INCOME` category from being assigned to an `EXPENSE` transaction?**
   > Using a composite Foreign Key `(category_id, transaction_type)` referencing `categories(category_id, category_type)`. PostgreSQL rejects any insert or update where the types don't match.

5. **What is the difference between `WHERE` and `HAVING`?**
   > `WHERE` filters individual rows *before* grouping (`WHERE transaction_type = 'EXPENSE'`), whereas `HAVING` filters groups *after* `GROUP BY` and aggregation (`HAVING SUM(amount) > 1500`).

6. **What is the difference between `INNER JOIN` and `LEFT JOIN`?**
   > `INNER JOIN` returns only categories that have at least one matching transaction. `LEFT JOIN` returns all categories, showing `0` (with `COALESCE`) for categories with no transactions yet.

7. **What is Row Level Security (RLS) in PostgreSQL/Supabase?**
   > RLS restricts which rows a database role (`anon` or `authenticated`) can `SELECT`, `INSERT`, `UPDATE`, or `DELETE` using SQL policy expressions (`USING` / `WITH CHECK`).
