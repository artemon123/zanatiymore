--liquibase formatted sql

--changeset zanatiymore:003-seed-demo-data

-- Демо-пользователи (пароль у обоих: demo123)
INSERT INTO users (email, password_hash, role, first_name, last_name) VALUES
    ('demo@zanatiymore.ru', '$2b$10$aOWPhDb1zq0.eD0dTeJIReRRR2CV7cVLwhW9p2MLPiKcBhcfqCW3G', 'ORGANIZER', 'Демо', 'Организатор'),
    ('user@zanatiymore.ru', '$2b$10$aOWPhDb1zq0.eD0dTeJIReRRR2CV7cVLwhW9p2MLPiKcBhcfqCW3G', 'USER', 'Иван', 'Петров')
ON CONFLICT (email) DO NOTHING;

-- Демо-организации
INSERT INTO organizations (owner_id, slug, name, type, description, address, lat, lng, phone, email, website, is_verified) VALUES
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'goncharnaya-masterskaya', 'Гончарная мастерская «Глина»', 'Творческая мастерская',
     'Учим работать на гончарном круге, лепить из глины и создавать керамику своими руками.', 'Москва, ул. Большая Никитская, 12', 55.7579, 37.6055,
     '+7 (495) 123-45-67', 'hello@glina.ru', 'https://glina.example.ru', true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'hokkeynyj-klub-avangard', 'Хоккейный клуб «Авангард»', 'Спортивный клуб',
     'Детские и взрослые группы по хоккею с шайбой. Тренировки на крытом катке.', 'Москва, Ленинградский просп., 36', 55.7863, 37.5356,
     '+7 (495) 987-65-43', 'info@avangard-hockey.ru', NULL, true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'klub-fishka', 'Клуб настольных игр «Фишка»', 'Клуб по интересам',
     'Настольные игры, мафия и дружеские посиделки. Можно прийти одному — найдёте компанию.', 'Москва, ул. Покровка, 27', 55.7626, 37.6401,
     '+7 (926) 111-22-33', 'play@fishka.club', NULL, false),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'vokalnaya-studiya-golos', 'Вокальная студия «Голос»', 'Студия',
     'Индивидуальные и групповые занятия вокалом для начинающих и продолжающих.', 'Москва, ул. Тверская, 18', 55.7648, 37.6056,
     '+7 (903) 555-44-33', 'sing@golos.studio', NULL, false)
ON CONFLICT (slug) DO NOTHING;

-- Демо-занятия
INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Гончарный круг для новичков', 'Мастер-класс',
       'Освойте гончарный круг с нуля: центровка, вытягивание стенок, глазуровка. Все материалы включены.',
       o.address, o.lat, o.lng, 16, false, 1500, 'занятие', false, true, true, true, '#b0713f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'goncharnaya-masterskaya'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Гончарный круг для новичков' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Лепка из глины для детей', 'Творческая мастерская',
       'Дети лепят фигурки, посуду и игрушки из натуральной глины. Развиваем моторику и фантазию.',
       o.address, o.lat, o.lng, 6, false, 900, 'занятие', false, false, true, false, '#d98e4a', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'goncharnaya-masterskaya'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Лепка из глины для детей' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Хоккей для взрослых', 'Тренировка',
       'Вечерние тренировки для взрослых: техника катания, броски, игровые комбинации. Экипировку можно взять в аренду.',
       o.address, o.lat, o.lng, NULL, true, 1200, 'тренировка', false, false, true, false, '#2f6f9f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'hokkeynyj-klub-avangard'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Хоккей для взрослых' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Детская хоккейная секция', 'Секция',
       'Набор детей от 7 лет. Обучение катанию и игре в хоккей с нуля. Первое занятие — пробное.',
       o.address, o.lat, o.lng, 7, false, 800, 'месяц', false, true, true, false, '#2f6f9f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'hokkeynyj-klub-avangard'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Детская хоккейная секция' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Мафия по пятницам', 'Настольная игра',
       'Классическая «Мафия» с ведущим. Новичкам объясним правила, можно прийти одному.',
       o.address, o.lat, o.lng, NULL, true, 500, 'вечер', false, false, true, true, '#7a4a9e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'klub-fishka'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Мафия по пятницам' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Игротека настольных игр', 'Игротека',
       'Бесплатная игротека по воскресеньям: большая коллекция настольных игр и ведущие, которые помогут разобраться.',
       o.address, o.lat, o.lng, NULL, false, NULL, NULL, true, false, true, true, '#4a9e6f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'klub-fishka'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Игротека настольных игр' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Вокал для начинающих', 'Урок',
       'Постановка дыхания и голоса, работа над любимыми песнями. Индивидуально или в мини-группе.',
       o.address, o.lat, o.lng, 14, false, 1000, 'занятие', false, true, true, false, '#c0506e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'vokalnaya-studiya-golos'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Вокал для начинающих' AND a.organization_id = o.id);

-- Связи занятий с категориями и тегами
INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'goncharnoe-delo'
WHERE o.slug = 'goncharnaya-masterskaya' AND a.title = 'Гончарный круг для новичков'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'goncharnaya-masterskaya' AND a.title = 'Гончарный круг для новичков'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'goncharnaya-masterskaya' AND a.title = 'Гончарный круг для новичков'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'lepka'
WHERE o.slug = 'goncharnaya-masterskaya' AND a.title = 'Лепка из глины для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'goncharnaya-masterskaya' AND a.title = 'Лепка из глины для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'hokkey'
WHERE o.slug = 'hokkeynyj-klub-avangard' AND a.title = 'Хоккей для взрослых'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'hokkey'
WHERE o.slug = 'hokkeynyj-klub-avangard' AND a.title = 'Детская хоккейная секция'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'hokkeynyj-klub-avangard' AND a.title = 'Детская хоккейная секция'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'mafia'
WHERE o.slug = 'klub-fishka' AND a.title = 'Мафия по пятницам'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'mozhno-prijti-odnomu'
WHERE o.slug = 'klub-fishka' AND a.title = 'Мафия по пятницам'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'nastolnye-igry'
WHERE o.slug = 'klub-fishka' AND a.title = 'Игротека настольных игр'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'mozhno-prijti-odnomu'
WHERE o.slug = 'klub-fishka' AND a.title = 'Игротека настольных игр'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'vokal'
WHERE o.slug = 'vokalnaya-studiya-golos' AND a.title = 'Вокал для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'dlya-novichkov'
WHERE o.slug = 'vokalnaya-studiya-golos' AND a.title = 'Вокал для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'probnoe-zanyatie'
WHERE o.slug = 'vokalnaya-studiya-golos' AND a.title = 'Вокал для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

-- Расписания (weekday: 0 = понедельник, 6 = воскресенье)
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '18:00'::time, '20:00'::time, 8, 8, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'goncharnaya-masterskaya' AND a.title = 'Гончарный круг для новичков'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '18:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 3, '18:00'::time, '20:00'::time, 8, 8, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'goncharnaya-masterskaya' AND a.title = 'Гончарный круг для новичков'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 3 AND s.start_time = '18:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5, '11:00'::time, '12:30'::time, 10, 6, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'goncharnaya-masterskaya' AND a.title = 'Лепка из глины для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 5 AND s.start_time = '11:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 0, '20:00'::time, '21:30'::time, 15, 15, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'hokkeynyj-klub-avangard' AND a.title = 'Хоккей для взрослых'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 0 AND s.start_time = '20:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 3, '20:00'::time, '21:30'::time, 15, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'hokkeynyj-klub-avangard' AND a.title = 'Хоккей для взрослых'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 3 AND s.start_time = '20:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '17:00'::time, '18:00'::time, 12, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'hokkeynyj-klub-avangard' AND a.title = 'Детская хоккейная секция'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 4, '17:00'::time, '18:00'::time, 12, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'hokkeynyj-klub-avangard' AND a.title = 'Детская хоккейная секция'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 4 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 4, '19:00'::time, '22:00'::time, 12, 5, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'klub-fishka' AND a.title = 'Мафия по пятницам'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 4 AND s.start_time = '19:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 6, '14:00'::time, '18:00'::time, 20, 20, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'klub-fishka' AND a.title = 'Игротека настольных игр'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 6 AND s.start_time = '14:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 2, '17:00'::time, '18:00'::time, 6, 3, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'vokalnaya-studiya-golos' AND a.title = 'Вокал для начинающих'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 2 AND s.start_time = '17:00'::time);
