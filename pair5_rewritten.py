import sqlite3

conn = sqlite3.connect(":memory:")
cursor = conn.cursor()

cursor.execute("""
CREATE TABLE wallet_txn (
    id INTEGER,
    user_id INTEGER,
    created_at TEXT,
    amount_paise INTEGER,
    note TEXT
)
""")

transactions = [
    (101, 7, "2026-01-01 10:00:00", 50000, "Deposit"),
    (102, 7, "2026-01-02 10:00:00", -12000, "Withdrawal"),
    (103, 7, "2026-01-03 10:00:00", -20000, "Payment A"),
    (104, 7, "2026-01-03 10:00:00", 2000, "Refund"),
    (105, 7, "2026-01-04 10:00:00", -5000, "Payment B")
]

cursor.executemany(
    "INSERT INTO wallet_txn VALUES (?, ?, ?, ?, ?)",
    transactions
)

query = """
SELECT
    id,
    created_at,
    amount_paise,
    SUM(amount_paise) OVER (
        PARTITION BY user_id
        ORDER BY created_at, id
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_balance_paise
FROM wallet_txn
ORDER BY created_at, id;
"""

for row in cursor.execute(query):
    print(row)

conn.close()