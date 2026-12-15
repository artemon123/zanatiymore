--liquibase formatted sql
-- Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.

--changeset zanatiymore:012-media
CREATE TABLE media_assets (
    id UUID PRIMARY KEY,
    uploader_id BIGINT NOT NULL REFERENCES users(id),
    kind TEXT NOT NULL CHECK (kind IN ('photo','logo','avatar')),
    card_slug TEXT REFERENCES leisure_cards(slug),
    state TEXT NOT NULL CHECK (state IN ('uploading','ready','deleting')),
    in_draft BOOLEAN NOT NULL DEFAULT FALSE,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    touched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (NOT published OR card_slug IS NOT NULL),
    CHECK (kind <> 'avatar' OR card_slug IS NULL)
);
CREATE INDEX media_assets_card ON media_assets(card_slug);
CREATE INDEX media_assets_pending ON media_assets(touched_at) WHERE NOT in_draft AND NOT published;
CREATE UNIQUE INDEX media_assets_avatar ON media_assets(uploader_id) WHERE kind='avatar' AND in_draft;
