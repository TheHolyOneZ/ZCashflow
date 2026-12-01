ALTER TABLE accounts ADD COLUMN sort_order INTEGER;

CREATE TABLE deposits (
    id                TEXT PRIMARY KEY,
    name              TEXT NOT NULL,
    account_id        TEXT NOT NULL REFERENCES accounts(id),
    payout_account_id TEXT REFERENCES accounts(id),
    category_id       TEXT REFERENCES categories(id),
    rate_ppm          INTEGER NOT NULL,
    every             TEXT NOT NULL DEFAULT 'month'
                      CHECK (every IN ('month', 'quarter', 'year', 'end')),
    start_on          TEXT NOT NULL,
    first_payment_on  TEXT,
    end_on            TEXT,
    post_from         TEXT NOT NULL,
    closed_on         TEXT,
    close_rate_ppm    INTEGER,
    renewed_from      TEXT,
    note              TEXT,
    created_at        TEXT NOT NULL,
    device_id         TEXT NOT NULL,
    updated_hlc       TEXT NOT NULL,
    deleted           INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX deposits_account ON deposits(account_id);

CREATE TRIGGER sync_deposits_i AFTER INSERT ON deposits BEGIN
    DELETE FROM sync_changes WHERE tbl = 'deposits' AND row_id = new.id;
    INSERT INTO sync_changes (tbl, row_id) VALUES ('deposits', new.id);
END;

CREATE TRIGGER sync_deposits_u AFTER UPDATE ON deposits BEGIN
    DELETE FROM sync_changes WHERE tbl = 'deposits' AND row_id = new.id;
    INSERT INTO sync_changes (tbl, row_id) VALUES ('deposits', new.id);
END;
