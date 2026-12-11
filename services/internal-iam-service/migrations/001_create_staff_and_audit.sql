-- Database: iam_db (Cluster 1: Internal Identity & Back-Office). Never shared with auth_db.
CREATE TABLE IF NOT EXISTS staff (
    id            VARCHAR(64)  PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(160) NOT NULL UNIQUE,
    role          VARCHAR(32)  NOT NULL
                  CHECK (role IN (
                      'SUPER_ADMIN',
                      'CS_AGENT',
                      'TRUST_SAFETY',
                      'FRAUD_RISK',
                      'FINANCE_OPS',
                      'CATEGORY_MERCH',
                      'LOGISTICS_OPS'
                  )),
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    password_hash TEXT         NOT NULL,
    salt          VARCHAR(64)  NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Append-only audit trail. Revoke UPDATE/DELETE from the application role in production.
CREATE TABLE IF NOT EXISTS audit_logs (
    id         VARCHAR(64) PRIMARY KEY,
    actor_id   VARCHAR(64) NOT NULL,
    actor_role VARCHAR(32) NOT NULL,
    method     VARCHAR(10) NOT NULL,
    path       TEXT        NOT NULL,
    status     INT         NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
