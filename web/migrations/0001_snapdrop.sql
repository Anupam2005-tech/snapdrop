CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  first_sign_in INTEGER,
  last_sign_in INTEGER
);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  issued INTEGER NOT NULL,
  expires INTEGER,
  credential TEXT
);
CREATE INDEX sessions_account ON sessions(account);
CREATE TABLE feedback (
  account_hash TEXT NOT NULL,
  id TEXT NOT NULL,
  body TEXT NOT NULL,
  expires INTEGER NOT NULL,
  PRIMARY KEY (account_hash, id)
);
CREATE TABLE deletion_barriers (
  account_hash TEXT PRIMARY KEY,
  deleted_at INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE TABLE deletion_receipts (
  token_hash TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);
CREATE TABLE transient_tokens (
  token TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE TABLE rate_buckets (
  scope TEXT NOT NULL,
  bucket TEXT NOT NULL,
  deadline INTEGER NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (scope, bucket, deadline)
);
CREATE INDEX feedback_expiry ON feedback(expires);
CREATE INDEX sessions_expiry ON sessions(expires) WHERE expires IS NOT NULL;
CREATE INDEX deletion_barriers_expiry ON deletion_barriers(expires);
CREATE INDEX deletion_receipts_expiry ON deletion_receipts(expires);
CREATE INDEX transient_tokens_expiry ON transient_tokens(expires);
CREATE INDEX rate_buckets_expiry ON rate_buckets(deadline);
