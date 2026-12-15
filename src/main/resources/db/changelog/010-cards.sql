--liquibase formatted sql
-- Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.

--changeset zanatiymore:010-cards
CREATE TABLE leisure_cards (
    slug TEXT PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    version BIGINT NOT NULL DEFAULT 1,
    draft JSONB NOT NULL,
    published JSONB,
    published_version BIGINT
);
CREATE INDEX leisure_cards_owner ON leisure_cards(owner_id);
