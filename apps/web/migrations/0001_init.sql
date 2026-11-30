-- Fund reference data and distribution history (from fund manager websites).
CREATE TABLE funds (
  ticker TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'etf',
  pay_frequency TEXT NOT NULL,
  issuer TEXT,
  strategy TEXT,
  inception_date TEXT,
  aum_millions REAL,
  expense_ratio REAL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE distributions (
  ticker TEXT NOT NULL REFERENCES funds(ticker),
  ex_date TEXT NOT NULL,
  pay_date TEXT,
  amount REAL NOT NULL,
  source_url TEXT,
  PRIMARY KEY (ticker, ex_date)
);

CREATE TABLE prices (
  ticker TEXT NOT NULL,
  date TEXT NOT NULL,
  close REAL NOT NULL,
  PRIMARY KEY (ticker, date)
);

CREATE TABLE feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'feedback',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
