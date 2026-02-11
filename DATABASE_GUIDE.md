# PostgreSQL Database Guide

## Accessing the Database

The PostgreSQL database runs in a Docker container named `debtplan-db`.

### Method 1: Interactive Shell

Open Terminal and run:

```bash
docker exec -it debtplan-db psql -U postgres -d debtplan
```

You'll see a prompt like `debtplan=#` where you can type SQL queries directly.

Type `\q` to exit.

### Method 2: One-off Query

Run a single query without entering the shell:

```bash
docker exec debtplan-db psql -U postgres -d debtplan -c "YOUR SQL HERE"
```

Example:
```bash
docker exec debtplan-db psql -U postgres -d debtplan -c "SELECT * FROM users;"
```

---

## Useful psql Commands

| Command | Description |
|---------|-------------|
| `\dt` | List all tables |
| `\d tablename` | Show table structure (columns, types) |
| `\d+ tablename` | Show table structure with more detail |
| `\l` | List all databases |
| `\du` | List all users/roles |
| `\?` | Help for psql commands |
| `\q` | Quit |

---

## Basic SQL Queries

```sql
-- Get all columns from a table
SELECT * FROM users;

-- Get specific columns
SELECT id, email FROM users;

-- Filter rows
SELECT * FROM accounts WHERE account_type = 'credit_card';

-- Sort results
SELECT * FROM accounts ORDER BY name;

-- Count rows
SELECT COUNT(*) FROM accounts;

-- Join tables (e.g., accounts with their balance segments)
SELECT a.name, bs.balance, bs.interest_rate
FROM accounts a
JOIN balance_segments bs ON a.id = bs.account_id;
```

---

## Database Tables

| Table | Purpose |
|-------|---------|
| `users` | User accounts (email, password hash) |
| `accounts` | Debt accounts (credit cards, loans) |
| `balance_segments` | Balance portions at different rates |
| `balance_transfer_offers` | Available BT offers per account |
| `payment_plans` | Saved payoff strategies |
| `scheduled_payments` | Projected future payments |
| `actual_payments` | Recorded real payments |
| `milestones` | Payoff milestones and goals |
| `alembic_version` | Database migration tracking |

---

## Connection Details

- **Host:** localhost (from your Mac) or `db` (from Docker containers)
- **Port:** 5432
- **Database:** debtplan
- **User:** postgres
- **Password:** postgres

---

## Example Queries for This App

```sql
-- List all user accounts
SELECT id, email, created_at FROM users;

-- List all debt accounts with balances
SELECT a.name, a.account_type, a.credit_limit,
       SUM(bs.balance) as total_balance
FROM accounts a
LEFT JOIN balance_segments bs ON a.id = bs.account_id
GROUP BY a.id;

-- View balance segments with promo info
SELECT a.name, bs.description, bs.balance,
       bs.interest_rate, bs.is_promotional, bs.promo_expires_at
FROM balance_segments bs
JOIN accounts a ON bs.account_id = a.id
ORDER BY a.name;

-- View balance transfer offers
SELECT a.name, bto.promotional_rate, bto.promo_duration_months,
       bto.transfer_fee_percent, bto.offer_expires_at
FROM balance_transfer_offers bto
JOIN accounts a ON bto.account_id = a.id;
```
