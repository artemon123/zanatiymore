--liquibase formatted sql
-- Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.

--changeset zanatiymore:013-addresses
CREATE TABLE personal_places (
    id UUID PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    city TEXT NOT NULL, district TEXT, address TEXT NOT NULL,
    lat DOUBLE PRECISION NOT NULL, lon DOUBLE PRECISION NOT NULL,
    UNIQUE(owner_id,city,address)
);

--changeset zanatiymore:013-stats
CREATE TABLE site_stats (
    day DATE NOT NULL, kind TEXT NOT NULL, label VARCHAR(100) NOT NULL,
    hits BIGINT NOT NULL DEFAULT 1,
    PRIMARY KEY(day,kind,label)
);

--changeset zanatiymore:013-profiles
CREATE TABLE leisure_profiles (
    id BIGSERIAL PRIMARY KEY,
    owner_id BIGINT NOT NULL REFERENCES users(id),
    name TEXT NOT NULL
);
CREATE UNIQUE INDEX leisure_profile_name ON leisure_profiles(owner_id,lower(btrim(name)));
ALTER TABLE leisure_cards ADD COLUMN profile_id BIGINT REFERENCES leisure_profiles(id);
ALTER TABLE leisure_cards ADD COLUMN published_profile_id BIGINT REFERENCES leisure_profiles(id);
INSERT INTO leisure_profiles(owner_id,name)
SELECT owner_id,btrim(info->>'organizer') FROM leisure_cards
CROSS JOIN LATERAL (VALUES (draft),(published)) AS versions(info)
WHERE btrim(info->>'organizer')<>'' ON CONFLICT DO NOTHING;
UPDATE leisure_cards c SET profile_id=p.id FROM leisure_profiles p
WHERE p.owner_id=c.owner_id AND lower(p.name)=lower(btrim(c.draft->>'organizer'));
UPDATE leisure_cards c SET published_profile_id=p.id FROM leisure_profiles p
WHERE p.owner_id=c.owner_id AND lower(p.name)=lower(btrim(c.published->>'organizer'));
CREATE TABLE profile_admins (
    profile_id BIGINT NOT NULL REFERENCES leisure_profiles(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invitation_hash TEXT UNIQUE,
    expires_at TIMESTAMPTZ,
    PRIMARY KEY (profile_id,user_id)
);
CREATE VIEW leisure_editors AS
    SELECT card_slug,user_id FROM leisure_card_coowners
    UNION ALL SELECT c.slug,a.user_id FROM leisure_cards c JOIN profile_admins a
        ON a.profile_id=c.profile_id WHERE a.invitation_hash IS NULL;
CREATE TABLE profile_comments (
    id BIGSERIAL PRIMARY KEY,
    profile_id BIGINT NOT NULL REFERENCES leisure_profiles(id) ON DELETE CASCADE,
    author_id BIGINT NOT NULL REFERENCES users(id),
    body VARCHAR(1500) NOT NULL,
    created TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX profile_comments_page ON profile_comments(profile_id,id);
CREATE INDEX leisure_profile_live ON leisure_cards(published_profile_id);
