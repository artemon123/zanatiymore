--liquibase formatted sql
-- Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.

--changeset zanatiymore:011-card-coowners
CREATE TABLE leisure_card_coowners (
    card_slug TEXT NOT NULL REFERENCES leisure_cards(slug) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (card_slug, user_id)
);
CREATE INDEX leisure_card_coowners_user ON leisure_card_coowners(user_id, card_slug);
