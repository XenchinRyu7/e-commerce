-- Database: order_db (Cluster 3: Core Order & Inventory)
CREATE TABLE IF NOT EXISTS orders (
    id             VARCHAR(64) PRIMARY KEY,
    buyer_id       VARCHAR(64) NOT NULL,
    product_id     VARCHAR(64) NOT NULL,
    product_name   VARCHAR(200) NOT NULL,
    quantity       INT NOT NULL CHECK (quantity > 0),
    unit_price_idr BIGINT NOT NULL,
    total_price_idr BIGINT NOT NULL,
    status         VARCHAR(32) NOT NULL DEFAULT 'PENDING_PAYMENT',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
