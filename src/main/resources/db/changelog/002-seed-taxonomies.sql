--liquibase formatted sql

--changeset zanatiymore:002-seed-taxonomies
INSERT INTO taxonomies (name, slug, icon, type, sort_order) VALUES
    ('Творчество', 'tvorchestvo', '🎨', 'CATEGORY', 10),
    ('Спорт', 'sport', '⚽', 'CATEGORY', 20),
    ('Клубы', 'kluby', '♟', 'CATEGORY', 30),
    ('Танцы', 'tanci', '💃', 'CATEGORY', 40),
    ('Музыка', 'muzyka', '🎵', 'CATEGORY', 50),
    ('Образование', 'obrazovanie', '📚', 'CATEGORY', 60)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO taxonomies (name, slug, icon, type, parent_id, sort_order) VALUES
    ('Керамика', 'keramika', NULL, 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'tvorchestvo'), 11),
    ('Гончарное дело', 'goncharnoe-delo', '🏺', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'tvorchestvo'), 12),
    ('Лепка', 'lepka', '🏺', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'tvorchestvo'), 13),
    ('Рисование', 'risovanie', '🖌', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'tvorchestvo'), 14),
    ('Живопись', 'zhivopis', NULL, 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'tvorchestvo'), 15),
    ('Рукоделие', 'rukodelie', '🧶', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'tvorchestvo'), 16),

    ('Хоккей', 'hokkey', '🏒', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'sport'), 21),
    ('Волейбол', 'voleybol', '🏐', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'sport'), 22),
    ('Футбол', 'futbol', '⚽', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'sport'), 23),
    ('Баскетбол', 'basketbol', '🏀', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'sport'), 24),

    ('Настольные игры', 'nastolnye-igry', '♟', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'kluby'), 31),
    ('Мафия', 'mafia', '🕵', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'kluby'), 32),

    ('Аргентинское танго', 'argentinskoe-tango', '💃', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'tanci'), 41),

    ('Вокал', 'vokal', '🎤', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'muzyka'), 51),
    ('Гитара', 'gitara', '🎸', 'CATEGORY', (SELECT id FROM taxonomies WHERE slug = 'muzyka'), 52)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO taxonomies (name, slug, icon, type, sort_order) VALUES
    ('Ремёсла', 'remesla', NULL, 'TAG', 100),
    ('Для новичков', 'dlya-novichkov', NULL, 'TAG', 101),
    ('Пробное занятие', 'probnoe-zanyatie', NULL, 'TAG', 102),
    ('Можно прийти одному', 'mozhno-prijti-odnomu', NULL, 'TAG', 103)
ON CONFLICT (slug) DO NOTHING;
