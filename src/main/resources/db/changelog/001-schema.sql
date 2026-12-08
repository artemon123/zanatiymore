--liquibase formatted sql

--changeset zanatiymore:001-schema
CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(32)  NOT NULL,
    first_name    VARCHAR(100),
    last_name     VARCHAR(100),
    phone         VARCHAR(32),
    created_at    TIMESTAMPTZ DEFAULT now(),
    updated_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE refresh_tokens (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked    BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_hash ON refresh_tokens (token_hash);

CREATE TABLE taxonomies (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(255) NOT NULL,
    slug       VARCHAR(255) UNIQUE NOT NULL,
    icon       VARCHAR(16),
    type       VARCHAR(16)  NOT NULL,
    parent_id  BIGINT REFERENCES taxonomies (id) ON DELETE RESTRICT,
    sort_order INT
);

CREATE INDEX idx_taxonomies_parent ON taxonomies (parent_id);
CREATE INDEX idx_taxonomies_type ON taxonomies (type);

CREATE TABLE organizations (
    id          BIGSERIAL PRIMARY KEY,
    owner_id    BIGINT NOT NULL REFERENCES users (id),
    slug        VARCHAR(150) UNIQUE NOT NULL,
    name        VARCHAR(255) NOT NULL,
    type        VARCHAR(100),
    description TEXT,
    address     VARCHAR(255),
    lat         DOUBLE PRECISION,
    lng         DOUBLE PRECISION,
    phone       VARCHAR(32),
    email       VARCHAR(255),
    website     VARCHAR(255),
    logo_url    VARCHAR(500),
    photos      JSONB,
    is_verified BOOLEAN DEFAULT false,
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_organizations_owner ON organizations (owner_id);

CREATE TABLE activities (
    id              BIGSERIAL PRIMARY KEY,
    organization_id BIGINT NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    type            VARCHAR(150),
    description     TEXT,
    address         VARCHAR(255),
    lat             DOUBLE PRECISION,
    lng             DOUBLE PRECISION,
    min_age         INT,
    adult_only      BOOLEAN DEFAULT false,
    price_from      NUMERIC(12,2),
    price_unit      VARCHAR(32),
    is_free         BOOLEAN DEFAULT false,
    has_trial       BOOLEAN DEFAULT false,
    allows_single   BOOLEAN DEFAULT true,
    can_come_alone  BOOLEAN DEFAULT false,
    color           VARCHAR(16),
    status          VARCHAR(32) DEFAULT 'PUBLISHED',
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_activities_organization ON activities (organization_id);
CREATE INDEX idx_activities_status ON activities (status);

CREATE TABLE activity_taxonomies (
    activity_id BIGINT NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
    taxonomy_id BIGINT NOT NULL REFERENCES taxonomies (id) ON DELETE CASCADE,
    PRIMARY KEY (activity_id, taxonomy_id)
);

CREATE INDEX idx_activity_taxonomies_taxonomy ON activity_taxonomies (taxonomy_id);

CREATE TABLE schedules (
    id              BIGSERIAL PRIMARY KEY,
    activity_id     BIGINT NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
    type            VARCHAR(16) NOT NULL,
    weekday         INT,
    date            DATE,
    start_time      TIME NOT NULL,
    end_time        TIME NOT NULL,
    seats_total     INT NOT NULL,
    seats_available INT NOT NULL,
    is_active       BOOLEAN DEFAULT true
);

CREATE INDEX idx_schedules_activity ON schedules (activity_id);

CREATE TABLE bookings (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users (id),
    activity_id BIGINT NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
    schedule_id BIGINT REFERENCES schedules (id) ON DELETE SET NULL,
    status      VARCHAR(32) DEFAULT 'PENDING',
    comment     TEXT,
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_bookings_user ON bookings (user_id);
CREATE INDEX idx_bookings_activity ON bookings (activity_id);
CREATE INDEX idx_bookings_status ON bookings (status);

CREATE TABLE favorites (
    user_id     BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    activity_id BIGINT NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id, activity_id)
);
