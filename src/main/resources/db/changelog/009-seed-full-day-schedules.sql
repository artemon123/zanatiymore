--liquibase formatted sql

--changeset zanatiymore:009-seed-full-day-schedules

-- Расписания «на весь день, одно за другим»: почасовые слоты подряд (утро → вечер)
-- для нескольких занятий. Нужно, чтобы на вертикальном таймлайне было видно плотно
-- заполненное расписание и полоску текущего времени.

-- Сначала убираем старые одиночные слоты у выбранных занятий, чтобы не было наложений.
DELETE FROM schedules
WHERE activity_id IN (
    SELECT a.id
    FROM activities a
    JOIN organizations o ON o.id = a.organization_id
    WHERE (o.slug = 'fishka-igroteka' AND a.title = 'Игротека настольных игр')
       OR (o.slug = 'glina-komendant' AND a.title = 'Гончарный круг для новичков')
       OR (o.slug = 'sportkomendant' AND a.title = 'Волейбол для взрослых')
       OR (o.slug = 'milonga-komendant' AND a.title = 'Аргентинское танго')
);

-- 1) Игротека настольных игр: каждый день 10:00–22:00, слоты по часу подряд.
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', d, make_time(h, 0, 0), make_time(h + 1, 0, 0), 20,
       CASE WHEN (h % 6) = 0 THEN 0 ELSE 20 - ((h * 7 + d) % 10) END, true
FROM activities a
JOIN organizations o ON o.id = a.organization_id
CROSS JOIN generate_series(0, 6) AS d
CROSS JOIN generate_series(10, 21) AS h
WHERE o.slug = 'fishka-igroteka' AND a.title = 'Игротека настольных игр'
  AND NOT EXISTS (
      SELECT 1 FROM schedules s
      WHERE s.activity_id = a.id AND s.weekday = d AND s.start_time = make_time(h, 0, 0)
  );

-- 2) Гончарный круг для новичков: каждый день 09:00–21:00, слоты по часу подряд.
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', d, make_time(h, 0, 0), make_time(h + 1, 0, 0), 8,
       CASE WHEN (h % 5) = 0 THEN 0 ELSE 8 - ((h + d) % 5) END, true
FROM activities a
JOIN organizations o ON o.id = a.organization_id
CROSS JOIN generate_series(0, 6) AS d
CROSS JOIN generate_series(9, 20) AS h
WHERE o.slug = 'glina-komendant' AND a.title = 'Гончарный круг для новичков'
  AND NOT EXISTS (
      SELECT 1 FROM schedules s
      WHERE s.activity_id = a.id AND s.weekday = d AND s.start_time = make_time(h, 0, 0)
  );

-- 3) Волейбол для взрослых: каждый день 08:00–20:00, слоты по часу подряд.
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', d, make_time(h, 0, 0), make_time(h + 1, 0, 0), 12,
       CASE WHEN (h % 7) = 0 THEN 0 ELSE 12 - ((h * 3 + d) % 8) END, true
FROM activities a
JOIN organizations o ON o.id = a.organization_id
CROSS JOIN generate_series(0, 6) AS d
CROSS JOIN generate_series(8, 19) AS h
WHERE o.slug = 'sportkomendant' AND a.title = 'Волейбол для взрослых'
  AND NOT EXISTS (
      SELECT 1 FROM schedules s
      WHERE s.activity_id = a.id AND s.weekday = d AND s.start_time = make_time(h, 0, 0)
  );

-- 4) Аргентинское танго: каждый день 10:00–22:00, слоты по часу подряд.
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', d, make_time(h, 0, 0), make_time(h + 1, 0, 0), 14,
       CASE WHEN (h % 4) = 0 THEN 0 ELSE 14 - ((h + d) % 6) END, true
FROM activities a
JOIN organizations o ON o.id = a.organization_id
CROSS JOIN generate_series(0, 6) AS d
CROSS JOIN generate_series(10, 21) AS h
WHERE o.slug = 'milonga-komendant' AND a.title = 'Аргентинское танго'
  AND NOT EXISTS (
      SELECT 1 FROM schedules s
      WHERE s.activity_id = a.id AND s.weekday = d AND s.start_time = make_time(h, 0, 0)
  );
