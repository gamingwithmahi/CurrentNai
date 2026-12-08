CREATE TABLE IF NOT EXISTS order_status_events (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  from_status VARCHAR(30),
  to_status VARCHAR(30) NOT NULL
    CHECK (to_status IN ('pending_review', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  actor_type VARCHAR(20) NOT NULL DEFAULT 'system'
    CHECK (actor_type IN ('system', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS order_status_events_order_idx
  ON order_status_events (order_id, created_at ASC);
