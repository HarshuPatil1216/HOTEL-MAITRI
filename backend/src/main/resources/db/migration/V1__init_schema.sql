-- ============================================================================
-- Hotel Maitri - Smart Restaurant Management System
-- V1: Initial Production PostgreSQL Schema
-- ============================================================================

CREATE TABLE roles (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(32) NOT NULL UNIQUE,
    description VARCHAR(255)
);

CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    full_name     VARCHAR(120) NOT NULL,
    username      VARCHAR(60)  NOT NULL UNIQUE,
    email         VARCHAR(150) UNIQUE,
    phone         VARCHAR(25),
    password_hash VARCHAR(255) NOT NULL,
    pin_hash      VARCHAR(255),
    role_id       BIGINT       NOT NULL REFERENCES roles(id),
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_role_id ON users(role_id);
CREATE INDEX idx_users_active ON users(active);

CREATE TABLE restaurant_settings (
    id               BIGSERIAL PRIMARY KEY,
    restaurant_name  VARCHAR(150) NOT NULL,
    tagline          VARCHAR(255),
    logo_url         VARCHAR(500),
    address          VARCHAR(500) NOT NULL,
    contact_number   VARCHAR(40)  NOT NULL,
    email            VARCHAR(150),
    opening_hours    VARCHAR(150),
    gst_number       VARCHAR(40),
    gst_percentage   NUMERIC(5,2) NOT NULL DEFAULT 5.00,
    currency_symbol  VARCHAR(10)  NOT NULL DEFAULT '₹',
    menu_theme       VARCHAR(40)  NOT NULL DEFAULT 'SAFFRON_HERITAGE',
    upi_id           VARCHAR(120),
    upi_name         VARCHAR(120),
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE restaurant_tables (
    id           BIGSERIAL PRIMARY KEY,
    table_number INTEGER      NOT NULL UNIQUE,
    display_name VARCHAR(60)  NOT NULL,
    capacity     INTEGER      NOT NULL DEFAULT 4,
    qr_token     VARCHAR(120) NOT NULL UNIQUE,
    status       VARCHAR(20)  NOT NULL DEFAULT 'AVAILABLE',
    active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tables_status ON restaurant_tables(status);

CREATE TABLE table_sessions (
    id                     BIGSERIAL PRIMARY KEY,
    table_id               BIGINT      NOT NULL REFERENCES restaurant_tables(id),
    session_code           VARCHAR(64) NOT NULL UNIQUE,
    status                 VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    opened_at              TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at              TIMESTAMP WITH TIME ZONE,
    opened_by              VARCHAR(80),
    closed_by_user_id      BIGINT REFERENCES users(id),
    loyalty_customer_phone VARCHAR(25)
);

CREATE INDEX idx_sessions_table_status ON table_sessions(table_id, status);
CREATE INDEX idx_sessions_opened_at ON table_sessions(opened_at);

CREATE TABLE menu_categories (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(300),
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE menu_items (
    id                    BIGSERIAL PRIMARY KEY,
    category_id           BIGINT         NOT NULL REFERENCES menu_categories(id),
    name                  VARCHAR(150)   NOT NULL,
    description           VARCHAR(600),
    price                 NUMERIC(12,2)  NOT NULL,
    image_url             VARCHAR(600),
    dietary_type          VARCHAR(20)    NOT NULL DEFAULT 'VEG',
    available             BOOLEAN        NOT NULL DEFAULT TRUE,
    preparation_time_mins INTEGER        NOT NULL DEFAULT 15,
    featured              BOOLEAN        NOT NULL DEFAULT FALSE,
    created_at            TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_menu_items_category ON menu_items(category_id);
CREATE INDEX idx_menu_items_available ON menu_items(available);

CREATE TABLE offers (
    id                 BIGSERIAL PRIMARY KEY,
    title              VARCHAR(150)  NOT NULL,
    description        VARCHAR(400),
    code               VARCHAR(40)   UNIQUE,
    discount_type      VARCHAR(20)   NOT NULL,
    discount_value     NUMERIC(12,2) NOT NULL,
    min_order_amount   NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    applicable_item_id BIGINT REFERENCES menu_items(id),
    start_date         TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date           TIMESTAMP WITH TIME ZONE NOT NULL,
    active             BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_offers_active_dates ON offers(active, start_date, end_date);

CREATE TABLE orders (
    id                   BIGSERIAL PRIMARY KEY,
    order_number         VARCHAR(40)   NOT NULL UNIQUE,
    table_id             BIGINT        NOT NULL REFERENCES restaurant_tables(id),
    session_id           BIGINT        NOT NULL REFERENCES table_sessions(id),
    source               VARCHAR(20)   NOT NULL,
    waiter_id            BIGINT REFERENCES users(id),
    status               VARCHAR(20)   NOT NULL DEFAULT 'NEW',
    special_instructions VARCHAR(500),
    subtotal_amount      NUMERIC(12,2) NOT NULL,
    idempotency_key      VARCHAR(100)  UNIQUE,
    created_at           TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    accepted_at          TIMESTAMP WITH TIME ZONE,
    preparing_at         TIMESTAMP WITH TIME ZONE,
    ready_at             TIMESTAMP WITH TIME ZONE,
    served_at            TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_orders_session_id ON orders(session_id);
CREATE INDEX idx_orders_table_id ON orders(table_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);

CREATE TABLE order_items (
    id                 BIGSERIAL PRIMARY KEY,
    order_id           BIGINT        NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id       BIGINT        NOT NULL REFERENCES menu_items(id),
    item_name_snapshot VARCHAR(150)  NOT NULL,
    unit_price         NUMERIC(12,2) NOT NULL,
    quantity           INTEGER       NOT NULL,
    line_total         NUMERIC(12,2) NOT NULL,
    notes              VARCHAR(255)
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_menu_item_id ON order_items(menu_item_id);

CREATE TABLE bills (
    id                   BIGSERIAL PRIMARY KEY,
    bill_number          VARCHAR(40)   NOT NULL UNIQUE,
    session_id           BIGINT        NOT NULL UNIQUE REFERENCES table_sessions(id),
    table_id             BIGINT        NOT NULL REFERENCES restaurant_tables(id),
    subtotal             NUMERIC(12,2) NOT NULL,
    discount_amount      NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    offer_id             BIGINT REFERENCES offers(id),
    gst_percentage       NUMERIC(5,2)  NOT NULL,
    gst_amount           NUMERIC(12,2) NOT NULL,
    grand_total          NUMERIC(12,2) NOT NULL,
    payment_status       VARCHAR(20)   NOT NULL DEFAULT 'PENDING',
    bill_status          VARCHAR(20)   NOT NULL DEFAULT 'OPEN',
    generated_by_user_id BIGINT        NOT NULL REFERENCES users(id),
    closed_by_user_id    BIGINT REFERENCES users(id),
    generated_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at            TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_bills_table_id ON bills(table_id);
CREATE INDEX idx_bills_bill_status ON bills(bill_status);
CREATE INDEX idx_bills_generated_at ON bills(generated_at);

CREATE TABLE bill_items (
    id           BIGSERIAL PRIMARY KEY,
    bill_id      BIGINT        NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    order_id     BIGINT        NOT NULL REFERENCES orders(id),
    menu_item_id BIGINT REFERENCES menu_items(id),
    item_name    VARCHAR(150)  NOT NULL,
    quantity     INTEGER       NOT NULL,
    unit_price   NUMERIC(12,2) NOT NULL,
    line_total   NUMERIC(12,2) NOT NULL
);

CREATE INDEX idx_bill_items_bill_id ON bill_items(bill_id);

CREATE TABLE payments (
    id                  BIGSERIAL PRIMARY KEY,
    bill_id             BIGINT        NOT NULL REFERENCES bills(id),
    amount              NUMERIC(12,2) NOT NULL,
    payment_method      VARCHAR(30)   NOT NULL,
    custom_method_label VARCHAR(80),
    reference_number    VARCHAR(120),
    gateway_provider    VARCHAR(60),
    gateway_status      VARCHAR(30)   NOT NULL DEFAULT 'MANUAL_RECORDED',
    recorded_by_user_id BIGINT        NOT NULL REFERENCES users(id),
    paid_at             TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes               VARCHAR(300)
);

CREATE INDEX idx_payments_bill_id ON payments(bill_id);
CREATE INDEX idx_payments_paid_at ON payments(paid_at);

CREATE TABLE feedback (
    id             BIGSERIAL PRIMARY KEY,
    session_id     BIGINT NOT NULL REFERENCES table_sessions(id),
    table_id       BIGINT NOT NULL REFERENCES restaurant_tables(id),
    food_rating    INTEGER NOT NULL,
    service_rating INTEGER NOT NULL,
    overall_rating INTEGER NOT NULL,
    comment        VARCHAR(1000),
    customer_name  VARCHAR(100),
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_feedback_created_at ON feedback(created_at);

CREATE TABLE staff_activity (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT REFERENCES users(id),
    username    VARCHAR(60)  NOT NULL,
    action_type VARCHAR(80)  NOT NULL,
    entity_type VARCHAR(60)  NOT NULL,
    entity_id   VARCHAR(80),
    details     VARCHAR(1000),
    ip_address  VARCHAR(64),
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_staff_activity_created_at ON staff_activity(created_at);
CREATE INDEX idx_staff_activity_user_id ON staff_activity(user_id);

CREATE TABLE loyalty_accounts (
    id             BIGSERIAL PRIMARY KEY,
    phone          VARCHAR(25)   NOT NULL UNIQUE,
    customer_name  VARCHAR(120),
    points_balance INTEGER       NOT NULL DEFAULT 0,
    total_visits   INTEGER       NOT NULL DEFAULT 0,
    total_spent    NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
