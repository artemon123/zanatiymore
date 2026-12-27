--liquibase formatted sql
-- Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.

--changeset zanatiymore:014-visitors
CREATE TABLE site_visitors (
    ip_hash BYTEA PRIMARY KEY
);
CREATE TABLE visitor_counter (
    singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (singleton),
    salt UUID NOT NULL DEFAULT gen_random_uuid(),
    total BIGINT NOT NULL DEFAULT 0
);
INSERT INTO visitor_counter DEFAULT VALUES;
