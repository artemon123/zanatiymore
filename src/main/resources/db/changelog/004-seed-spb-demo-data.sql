--liquibase formatted sql

--changeset zanatiymore:004-seed-spb-demo-data

-- Тестовые организации в Санкт-Петербурге (владелец — demo@zanatiymore.ru)
INSERT INTO organizations (owner_id, slug, name, type, description, address, lat, lng, phone, email, website, is_verified) VALUES
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'goncharnaya-masterskaya-neva', 'Гончарная мастерская «Нева»', 'Творческая мастерская',
     'Гончарный круг, ручная лепка и глазуровка. Все материалы включены, уютная мастерская в центре Петербурга.', 'Санкт-Петербург, Невский просп., 28', 59.9358, 30.3263,
     '+7 (812) 245-11-22', 'hello@neva-clay.ru', 'https://neva-clay.example.ru', true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'shkola-tancev-ritm', 'Школа танцев «Ритм»', 'Студия танцев',
     'Аргентинское танго, сальса и парные танцы. Группы для начинающих и продолжающих, можно без партнёра.', 'Санкт-Петербург, ул. Рубинштейна, 5', 59.9287, 30.3427,
     '+7 (812) 640-33-44', 'dance@ritm.spb.ru', NULL, true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'hokkeynyj-klub-nevskij-led', 'Хоккейный клуб «Невский лёд»', 'Спортивный клуб',
     'Детские и взрослые группы по хоккею на крытом катке. Экипировку можно взять в аренду.', 'Санкт-Петербург, просп. Большевиков, 54', 59.9066, 30.4696,
     '+7 (812) 777-88-99', 'info@nevskiy-led.ru', NULL, true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'vokalnaya-studiya-dzhaz', 'Вокальная студия «Джаз»', 'Студия',
     'Индивидуальные занятия вокалом, постановка голоса и дыхания, работа с репертуаром.', 'Санкт-Петербург, Каменноостровский просп., 15', 59.9649, 30.3128,
     '+7 (921) 555-66-77', 'sing@jazz.spb.ru', NULL, false),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'muzykalnaya-studiya-struny', 'Музыкальная студия «Струны»', 'Студия',
     'Уроки игры на гитаре с нуля, классика и аккомпанемент. Индивидуально и в мини-группах.', 'Санкт-Петербург, Лиговский просп., 50', 59.9235, 30.3540,
     '+7 (921) 222-33-44', 'struny@music.spb.ru', NULL, false)
ON CONFLICT (slug) DO NOTHING;

-- Занятия
INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Гончарный круг для новичков', 'Мастер-класс',
       'Освойте гончарный круг с нуля: центровка, вытягивание стенок, глазуровка. Все материалы включены.',
       o.address, o.lat, o.lng, 16, false, 1600, 'занятие', false, true, true, true, '#b0713f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'goncharnaya-masterskaya-neva'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Гончарный круг для новичков' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Лепка из глины для детей', 'Творческая мастерская',
       'Дети лепят фигурки и посуду из натуральной глины. Развиваем моторику и фантазию, все материалы выдаются на месте.',
       o.address, o.lat, o.lng, 6, false, 950, 'занятие', false, false, true, false, '#d98e4a', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'goncharnaya-masterskaya-neva'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Лепка из глины для детей' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Аргентинское танго для начинающих', 'Танцевальный класс',
       'Базовые шаги, ведение и музыкальность. Партнёр не обязателен — пары меняются на занятии.',
       o.address, o.lat, o.lng, NULL, true, 800, 'занятие', false, true, true, true, '#b24a7b', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'shkola-tancev-ritm'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Аргентинское танго для начинающих' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Хоккей для взрослых', 'Тренировка',
       'Вечерние тренировки для взрослых: техника катания, броски, игровые комбинации. Экипировку можно взять в аренду.',
       o.address, o.lat, o.lng, NULL, true, 1300, 'тренировка', false, false, true, false, '#2f6f9f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'hokkeynyj-klub-nevskij-led'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Хоккей для взрослых' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Детская хоккейная секция', 'Секция',
       'Набор детей от 7 лет. Обучение катанию и игре в хоккей с нуля. Первое занятие — пробное.',
       o.address, o.lat, o.lng, 7, false, 850, 'месяц', false, true, true, false, '#2f6f9f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'hokkeynyj-klub-nevskij-led'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Детская хоккейная секция' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Вокал для начинающих', 'Урок',
       'Постановка дыхания и голоса, работа над любимыми песнями. Индивидуально или в мини-группе.',
       o.address, o.lat, o.lng, 14, false, 1100, 'занятие', false, true, true, false, '#c0506e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'vokalnaya-studiya-dzhaz'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Вокал для начинающих' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Гитара с нуля', 'Урок',
       'Посадка, постановка рук, первые аккорды и бой. Инструмент можно взять в студии.',
       o.address, o.lat, o.lng, 12, false, 900, 'занятие', false, true, true, false, '#4a7d9e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'muzykalnaya-studiya-struny'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Гитара с нуля' AND a.organization_id = o.id);

-- Связи занятий с категориями и тегами
INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'goncharnoe-delo'
WHERE o.slug = 'goncharnaya-masterskaya-neva' AND a.title = 'Гончарный круг для новичков'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'goncharnaya-masterskaya-neva' AND a.title = 'Гончарный круг для новичков'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'goncharnaya-masterskaya-neva' AND a.title = 'Гончарный круг для новичков'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'lepka'
WHERE o.slug = 'goncharnaya-masterskaya-neva' AND a.title = 'Лепка из глины для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'goncharnaya-masterskaya-neva' AND a.title = 'Лепка из глины для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'argentinskoe-tango'
WHERE o.slug = 'shkola-tancev-ritm' AND a.title = 'Аргентинское танго для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'shkola-tancev-ritm' AND a.title = 'Аргентинское танго для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'shkola-tancev-ritm' AND a.title = 'Аргентинское танго для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'hokkey'
WHERE o.slug = 'hokkeynyj-klub-nevskij-led' AND a.title = 'Хоккей для взрослых'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'hokkey'
WHERE o.slug = 'hokkeynyj-klub-nevskij-led' AND a.title = 'Детская хоккейная секция'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'hokkeynyj-klub-nevskij-led' AND a.title = 'Детская хоккейная секция'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'vokal'
WHERE o.slug = 'vokalnaya-studiya-dzhaz' AND a.title = 'Вокал для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'vokalnaya-studiya-dzhaz' AND a.title = 'Вокал для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'vokalnaya-studiya-dzhaz' AND a.title = 'Вокал для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'gitara'
WHERE o.slug = 'muzykalnaya-studiya-struny' AND a.title = 'Гитара с нуля'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'muzykalnaya-studiya-struny' AND a.title = 'Гитара с нуля'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

-- Расписания (weekday: 0 = понедельник, 6 = воскресенье)
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '18:00'::time, '20:00'::time, 8, 8, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'goncharnaya-masterskaya-neva' AND a.title = 'Гончарный круг для новичков'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '18:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 3, '18:00'::time, '20:00'::time, 8, 8, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'goncharnaya-masterskaya-neva' AND a.title = 'Гончарный круг для новичков'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 3 AND s.start_time = '18:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5, '11:00'::time, '12:30'::time, 10, 6, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'goncharnaya-masterskaya-neva' AND a.title = 'Лепка из глины для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 5 AND s.start_time = '11:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 2, '19:00'::time, '20:30'::time, 12, 4, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'shkola-tancev-ritm' AND a.title = 'Аргентинское танго для начинающих'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 2 AND s.start_time = '19:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 0, '20:00'::time, '21:30'::time, 15, 15, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'hokkeynyj-klub-nevskij-led' AND a.title = 'Хоккей для взрослых'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 0 AND s.start_time = '20:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 3, '20:00'::time, '21:30'::time, 15, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'hokkeynyj-klub-nevskij-led' AND a.title = 'Хоккей для взрослых'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 3 AND s.start_time = '20:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '17:00'::time, '18:00'::time, 12, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'hokkeynyj-klub-nevskij-led' AND a.title = 'Детская хоккейная секция'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 4, '17:00'::time, '18:00'::time, 12, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'hokkeynyj-klub-nevskij-led' AND a.title = 'Детская хоккейная секция'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 4 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 2, '17:00'::time, '18:00'::time, 6, 3, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'vokalnaya-studiya-dzhaz' AND a.title = 'Вокал для начинающих'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 2 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5, '16:00'::time, '17:00'::time, 5, 2, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'muzykalnaya-studiya-struny' AND a.title = 'Гитара с нуля'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 5 AND s.start_time = '16:00'::time);
