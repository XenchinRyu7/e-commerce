-- Database: payment_db (Cluster 4: Fintech, Payment & Escrow)
CREATE TABLE IF NOT EXISTS payments (
    id             VARCHAR(64) PRIMARY KEY,
    order_id       VARCHAR(64) NOT NULL,
    buyer_id       VARCHAR(64) NOT NULL,
    method         VARCHAR(32) NOT NULL,
    virtual_number VARCHAR(64) NOT NULL,
    amount_idr     BIGINT NOT NULL CHECK (amount_idr > 0),
    status         VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    escrow_status  VARCHAR(32) NOT NULL DEFAULT 'NONE',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    paid_at        TIMESTAMPTZ
);
