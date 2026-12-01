-- Saved portfolios. Holdings and settings are JSON so the calculator can grow without migrations.
-- holdings: [{ "ticker": "QDTE", "amount": 10000 }]   settings: { "years": 5, "annualContribution": 0, "reinvest": true }
CREATE TABLE portfolio (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  holdings TEXT NOT NULL DEFAULT '[]',
  settings TEXT NOT NULL DEFAULT '{}',
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX portfolio_userId_idx ON portfolio (userId);

-- Pro checks look subscriptions up by user.
CREATE INDEX subscription_referenceId_idx ON subscription (referenceId);
