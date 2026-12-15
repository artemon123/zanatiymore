--liquibase formatted sql

--changeset zanatiymore:008-seed-consecutive-schedules

-- Занятие с расписанием «одно за другим», чтобы наглядно видеть вертикальный таймлайн
-- (слоты идут подряд без разрывов) и полоску текущего времени.

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Творческий интенсив «Лепка и роспись»', 'Мастер-класс',
       'Серия занятий подряд: лепка, роспись, глазуровка. Слоты идут один за другим, можно прийти на любой.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 6, false, 950, 'занятие', false, true, true, false, '#c06b3e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'severnyy-svet'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Творческий интенсив «Лепка и роспись»' AND a.organization_id = o.id);

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'lepka'
WHERE o.slug = 'severnyy-svet' AND a.title = 'Творческий интенсив «Лепка и роспись»'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'severnyy-svet' AND a.title = 'Творческий интенсив «Лепка и роспись»'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

-- Расписание на субботу (weekday = 5): 8 слотов подряд, с 10:00 до 18:00.
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5,
       (h || ' hours')::interval::time,
       ((h + 1) || ' hours')::interval::time,
       8,
       CASE WHEN h = 14 THEN 0 ELSE 8 - ((h - 10) % 4) END,
       true
FROM activities a
JOIN organizations o ON o.id = a.organization_id
CROSS JOIN (VALUES (10), (11), (12), (13), (14), (15), (16), (17)) AS t(h)
WHERE o.slug = 'severnyy-svet' AND a.title = 'Творческий интенсив «Лепка и роспись»'
  AND NOT EXISTS (
    SELECT 1 FROM schedules s
    WHERE s.activity_id = a.id AND s.weekday = 5
      AND s.start_time = (h || ' hours')::interval::time
  );

-- Дополнительно — будни (понедельник, weekday = 0) с двумя сменами подряд вечером.
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 0,
       (h || ' hours')::interval::time,
       ((h + 1) || ' hours')::interval::time,
       8, 6, true
FROM activities a
JOIN organizations o ON o.id = a.organization_id
CROSS JOIN (VALUES (16), (17)) AS t(h)
WHERE o.slug = 'severnyy-svet' AND a.title = 'Творческий интенсив «Лепка и роспись»'
  AND NOT EXISTS (
    SELECT 1 FROM schedules s
    WHERE s.activity_id = a.id AND s.weekday = 0
      AND s.start_time = (h || ' hours')::interval::time
  );
