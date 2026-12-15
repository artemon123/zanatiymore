--liquibase formatted sql

--changeset zanatiymore:005-city-and-primorsky

-- Город занятий: добавляем колонку и заполняем по существующим адресам
ALTER TABLE activities ADD COLUMN IF NOT EXISTS city VARCHAR(100);

UPDATE activities SET city = 'Москва' WHERE address ILIKE 'Москва%';
UPDATE activities SET city = 'Санкт-Петербург' WHERE address ILIKE 'Санкт-Петербург%';

-- Демо-организации в Приморском районе Санкт-Петербурга (владелец — demo@zanatiymore.ru)
INSERT INTO organizations (owner_id, slug, name, type, description, address, lat, lng, phone, email, website, is_verified) VALUES
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'robotoprimore', 'Детский центр робототехники «РобоПриморье»', 'Образовательный центр',
     'Конструирование и программирование роботов на LEGO. Группы по возрастам, инженерное мышление и командные проекты.', 'Санкт-Петербург, Богатырский просп., 61', 59.9986, 30.2602,
     '+7 (812) 301-45-67', 'hello@roboprimore.ru', 'https://roboprimore.example.ru', true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'primorskiy-zal', 'Спортивный клуб «Приморский зал»', 'Спортивный клуб',
     'Дзюдо и самбо для детей и взрослых. Опытные тренеры, малые группы, подготовка к соревнованиям.', 'Санкт-Петербург, просп. Испытателей, 29', 60.0022, 30.2559,
     '+7 (812) 640-88-77', 'sport@primzall.ru', NULL, true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'severnyy-svet', 'Художественная студия «Северный свет»', 'Творческая студия',
     'Рисование акварелью и гуашью, живопись, основы композиции. Занятия для детей и взрослых, материалы включены.', 'Санкт-Петербург, Комендантский просп., 10', 60.0047, 30.2536,
     '+7 (921) 333-21-90', 'art@severnyy-svet.ru', NULL, false),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'futbol-primore', 'Футбольная школа «Приморье»', 'Спортивная школа',
     'Детский футбол с 6 лет: техника, координация, игровая практика. Тренировки на открытом поле и в зале.', 'Санкт-Петербург, Планерная ул., 59', 60.0138, 30.2477,
     '+7 (812) 777-30-30', 'team@futbol-primore.ru', NULL, false)
ON CONFLICT (slug) DO NOTHING;

-- Занятия (city = Санкт-Петербург)
INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Робототехника для детей', 'Кружок',
       'Собираем и программируем роботов на LEGO: механика, датчики, первые алгоритмы. Группы по возрасту, первое занятие — пробное.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 7, false, 900, 'занятие', false, true, true, false, '#4a7d9e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'robotoprimore'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Робототехника для детей' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Дзюдо для детей', 'Секция',
       'Базовая техника дзюдо, дисциплина и общая физическая подготовка. Первое занятие бесплатно.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 5, false, 700, 'месяц', false, true, true, false, '#2f6f9f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'primorskiy-zal'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Дзюдо для детей' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Самбо для взрослых', 'Тренировка',
       'Самбо для взрослых: техника бросков, борьба в партере, функциональная подготовка. Можно прийти одному.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', NULL, true, 1000, 'месяц', false, false, true, true, '#b24a4a', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'primorskiy-zal'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Самбо для взрослых' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Рисование акварелью', 'Мастер-класс',
       'Основы акварельной живописи: цвет, свет, композиция. Рисуем с натуры и по воображению, материалы выдаются на месте.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 8, false, 850, 'занятие', false, true, true, false, '#d98e4a', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'severnyy-svet'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Рисование акварелью' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Футбол для детей', 'Секция',
       'Футбольные тренировки для детей от 6 лет: техника владения мячом, координация, мини-матчи. Первое занятие — пробное.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 6, false, 800, 'месяц', false, true, true, false, '#3f9e5f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'futbol-primore'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Футбол для детей' AND a.organization_id = o.id);

-- Связи занятий с категориями и тегами
INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'obrazovanie'
WHERE o.slug = 'robotoprimore' AND a.title = 'Робототехника для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'robotoprimore' AND a.title = 'Робототехника для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'robotoprimore' AND a.title = 'Робототехника для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'sport'
WHERE o.slug = 'primorskiy-zal' AND a.title = 'Дзюдо для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'primorskiy-zal' AND a.title = 'Дзюдо для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'sport'
WHERE o.slug = 'primorskiy-zal' AND a.title = 'Самбо для взрослых'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'mozhno-prijti-odnomu'
WHERE o.slug = 'primorskiy-zal' AND a.title = 'Самбо для взрослых'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'risovanie'
WHERE o.slug = 'severnyy-svet' AND a.title = 'Рисование акварелью'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'severnyy-svet' AND a.title = 'Рисование акварелью'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'futbol'
WHERE o.slug = 'futbol-primore' AND a.title = 'Футбол для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'futbol-primore' AND a.title = 'Футбол для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

-- Расписания (weekday: 0 = понедельник, 6 = воскресенье)
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 2, '17:00'::time, '18:00'::time, 10, 10, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'robotoprimore' AND a.title = 'Робототехника для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 2 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5, '12:00'::time, '13:00'::time, 10, 6, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'robotoprimore' AND a.title = 'Робототехника для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 5 AND s.start_time = '12:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 0, '17:00'::time, '18:00'::time, 12, 8, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'primorskiy-zal' AND a.title = 'Дзюдо для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 0 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 3, '17:00'::time, '18:00'::time, 12, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'primorskiy-zal' AND a.title = 'Дзюдо для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 3 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '20:00'::time, '21:30'::time, 14, 9, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'primorskiy-zal' AND a.title = 'Самбо для взрослых'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '20:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 3, '20:00'::time, '21:30'::time, 14, 14, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'primorskiy-zal' AND a.title = 'Самбо для взрослых'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 3 AND s.start_time = '20:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5, '11:00'::time, '12:30'::time, 8, 5, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'severnyy-svet' AND a.title = 'Рисование акварелью'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 5 AND s.start_time = '11:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '16:00'::time, '17:00'::time, 14, 10, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'futbol-primore' AND a.title = 'Футбол для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '16:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 4, '16:00'::time, '17:00'::time, 14, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'futbol-primore' AND a.title = 'Футбол для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 4 AND s.start_time = '16:00'::time);
