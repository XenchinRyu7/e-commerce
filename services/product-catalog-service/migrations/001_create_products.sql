-- Database: catalog_db (Cluster 2: Catalog & Discovery)
CREATE TABLE IF NOT EXISTS products (
    id          VARCHAR(64) PRIMARY KEY,
    merchant_id VARCHAR(64) NOT NULL,
    name        VARCHAR(200) NOT NULL,
    category    VARCHAR(80) NOT NULL,
    description TEXT,
    price_idr   BIGINT NOT NULL CHECK (price_idr > 0),
    stock       INT NOT NULL CHECK (stock >= 0),
    status      VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_merchant ON products(merchant_id);
