--liquibase formatted sql

--changeset zanatiymore:007-seed-komendantsky

-- Организации вдоль Комендантского проспекта (Приморский район, Санкт-Петербург)
INSERT INTO organizations (owner_id, slug, name, type, description, address, lat, lng, phone, email, website, is_verified) VALUES
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'sportkomendant', 'Спортивный клуб «Комендант»', 'Спортивный клуб',
     'Волейбол и баскетбол для детей и взрослых в зале рядом с метро «Комендантский проспект». Малые группы и опытные тренеры.', 'Санкт-Петербург, Комендантский просп., 15', 60.0065, 30.2530,
     '+7 (812) 309-11-22', 'sport@komendant.ru', NULL, true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'akvarel-komendant', 'Творческая мастерская «Акварель»', 'Творческая мастерская',
     'Рисование акварелью и живопись маслом для детей и взрослых. Материалы включены, работаем по предварительной записи.', 'Санкт-Петербург, Комендантский просп., 21', 60.0085, 30.2520,
     '+7 (921) 418-33-44', 'art@akvarel-komendant.ru', NULL, true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'fishka-igroteka', 'Клуб настольных игр «Фишка»', 'Клуб по интересам',
     'Большая коллекция настольных игр, игротеки по выходным и вечера «Мафии» с ведущим. Новичкам помогут разобраться.', 'Санкт-Петербург, Комендантский просп., 27', 60.0105, 30.2510,
     '+7 (812) 612-55-66', 'play@fishka.spb.ru', NULL, false),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'milonga-komendant', 'Танцевальная студия «Милонга»', 'Танцевальная студия',
     'Аргентинское танго для начинающих и продолжающих. Партнёр не обязателен, на занятиях пары меняются.', 'Санкт-Петербург, Комендантский просп., 33', 60.0125, 30.2500,
     '+7 (921) 555-18-90', 'dance@milonga-komendant.ru', NULL, true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'zvuk-komendant', 'Музыкальная студия «Комендантский звук»', 'Музыкальная студия',
     'Вокал и гитара с нуля. Индивидуальные занятия и мини-группы, инструменты можно взять в студии.', 'Санкт-Петербург, Комендантский просп., 40', 60.0145, 30.2490,
     '+7 (812) 730-22-33', 'hello@zvuk-komendant.ru', NULL, false),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'progress-komendant', 'Образовательный центр «Прогресс»', 'Образовательный центр',
     'Робототехника и программирование для детей в игровой форме. Проектный подход, малые группы, первое занятие — пробное.', 'Санкт-Петербург, Комендантский просп., 45', 60.0165, 30.2480,
     '+7 (812) 640-99-00', 'edu@progress-komendant.ru', 'https://progress-komendant.example.ru', true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'glina-komendant', 'Гончарная мастерская «Глина»', 'Творческая мастерская',
     'Гончарный круг, ручная лепка и керамика. Все материалы и обжиг включены, уютная мастерская на Комендантском.', 'Санкт-Петербург, Комендантский просп., 51', 60.0185, 30.2470,
     '+7 (921) 333-40-40', 'clay@glina-komendant.ru', NULL, true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'led-komendant', 'Хоккейная школа «Лёд»', 'Спортивная школа',
     'Детский хоккей с нуля: обучение катанию, техника, игровые комбинации. Экипировку можно взять в аренду.', 'Санкт-Петербург, Комендантский просп., 58', 60.0205, 30.2460,
     '+7 (812) 777-45-45', 'led@komendant.ru', NULL, false),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'futbol-komendant', 'Футбольная школа «Комендантский»', 'Спортивная школа',
     'Детский футбол с 6 лет: техника владения мячом, координация и мини-матчи. Тренировки в зале и на поле.', 'Санкт-Петербург, Комендантский просп., 64', 60.0225, 30.2450,
     '+7 (812) 640-77-88', 'team@futbol-komendant.ru', NULL, true),
    ((SELECT id FROM users WHERE email = 'demo@zanatiymore.ru'), 'uyut-komendant', 'Студия рукоделия «Уют»', 'Творческая мастерская',
     'Вязание, вышивка и другие уютные техники рукоделия. Материалы включены, можно прийти без опыта.', 'Санкт-Петербург, Комендантский просп., 71', 60.0245, 30.2440,
     '+7 (921) 222-60-70', 'hello@uyut-komendant.ru', NULL, false)
ON CONFLICT (slug) DO NOTHING;

-- Занятия (city = Санкт-Петербург)
INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Волейбол для взрослых', 'Тренировка',
       'Любительский волейбол: техника, подача, командная игра. Первое занятие — пробное.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', NULL, true, 600, 'месяц', false, true, true, true, '#2f6f9f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'sportkomendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Волейбол для взрослых' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Баскетбол для детей', 'Секция',
       'Базовые навыки баскетбола, координация и командная игра. Группы по возрасту, первое занятие — пробное.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 8, false, 750, 'месяц', false, true, true, false, '#b24a7b', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'sportkomendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Баскетбол для детей' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Рисование акварелью', 'Мастер-класс',
       'Цвет, свет и композиция — рисуем с натуры и по воображению. Материалы выдаются на месте.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 8, false, 850, 'занятие', false, true, true, false, '#d98e4a', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'akvarel-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Рисование акварелью' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Живопись маслом', 'Мастер-класс',
       'Основы масляной живописи для взрослых. Холст и краски входят в стоимость.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', NULL, true, 1800, 'занятие', false, false, true, true, '#b0713f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'akvarel-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Живопись маслом' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Игротека настольных игр', 'Игротека',
       'Бесплатная игротека по выходным: большая коллекция настолок, новичкам помогут разобраться.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', NULL, false, NULL, NULL, true, false, true, true, '#7a4a9e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'fishka-igroteka'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Игротека настольных игр' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Мафия по пятницам', 'Настольная игра',
       'Классическая «Мафия» с ведущим. Можно прийти одному — компания соберётся на месте.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', NULL, true, 500, 'вечер', false, false, true, true, '#7a4a9e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'fishka-igroteka'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Мафия по пятницам' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Аргентинское танго', 'Танцевальный класс',
       'Базовые шаги, ведение и музыкальность аргентинского танго. Партнёр не обязателен.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', NULL, true, 800, 'занятие', false, true, true, true, '#b24a7b', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'milonga-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Аргентинское танго' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Танго для начинающих', 'Танцевальный класс',
       'Мягкий старт для тех, кто никогда не танцевал танго: базовые шаги и ведение.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', NULL, true, 750, 'занятие', false, true, true, true, '#b24a7b', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'milonga-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Танго для начинающих' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Вокал для начинающих', 'Урок',
       'Постановка дыхания и голоса, работа над любимыми песнями. Первое занятие — пробное.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 14, false, 1100, 'занятие', false, true, true, false, '#c0506e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'zvuk-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Вокал для начинающих' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Гитара с нуля', 'Урок',
       'Посадка, постановка рук, первые аккорды и бой. Инструмент можно взять в студии.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 12, false, 900, 'занятие', false, true, true, false, '#4a7d9e', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'zvuk-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Гитара с нуля' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Робототехника для детей', 'Кружок',
       'Собираем и программируем роботов, развиваем инженерное мышление. Первое занятие — пробное.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 7, false, 900, 'занятие', false, true, true, false, '#3f9e5f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'progress-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Робототехника для детей' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Программирование для детей', 'Кружок',
       'Основы программирования в игровой форме и первые проекты. Группы по возрасту.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 9, false, 950, 'занятие', false, true, true, false, '#3f9e5f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'progress-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Программирование для детей' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Гончарный круг для новичков', 'Мастер-класс',
       'Освойте гончарный круг с нуля: центровка, вытягивание стенок, глазуровка. Все материалы включены.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 16, false, 1600, 'занятие', false, true, true, true, '#b0713f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'glina-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Гончарный круг для новичков' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Керамика своими руками', 'Мастер-класс',
       'Ручная лепка, глазуровка и обжиг готовых изделий. Работаем в мини-группах.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 14, false, 1400, 'занятие', false, false, true, false, '#d98e4a', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'glina-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Керамика своими руками' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Детская хоккейная секция', 'Секция',
       'Набор детей от 7 лет. Обучение катанию и игре в хоккей с нуля. Первое занятие — пробное.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 7, false, 850, 'месяц', false, true, true, false, '#2f6f9f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'led-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Детская хоккейная секция' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Футбол для детей', 'Секция',
       'Футбольные тренировки для детей от 6 лет: техника, координация, мини-матчи. Первое занятие — пробное.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 6, false, 800, 'месяц', false, true, true, false, '#3f9e5f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'futbol-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Футбол для детей' AND a.organization_id = o.id);

INSERT INTO activities (organization_id, title, type, description, address, lat, lng, city, min_age, adult_only, price_from, price_unit, is_free, has_trial, allows_single, can_come_alone, color, status)
SELECT o.id, 'Рукоделие и вязание', 'Мастер-класс',
       'Вязание, вышивка и другие уютные техники рукоделия. Можно прийти без опыта, материалы включены.',
       o.address, o.lat, o.lng, 'Санкт-Петербург', 12, false, 700, 'занятие', false, true, true, true, '#b0713f', 'PUBLISHED'
FROM organizations o WHERE o.slug = 'uyut-komendant'
  AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.title = 'Рукоделие и вязание' AND a.organization_id = o.id);

-- Связи занятий с категориями
INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'voleybol'
WHERE o.slug = 'sportkomendant' AND a.title = 'Волейбол для взрослых'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'basketbol'
WHERE o.slug = 'sportkomendant' AND a.title = 'Баскетбол для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'risovanie'
WHERE o.slug = 'akvarel-komendant' AND a.title = 'Рисование акварелью'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'zhivopis'
WHERE o.slug = 'akvarel-komendant' AND a.title = 'Живопись маслом'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'nastolnye-igry'
WHERE o.slug = 'fishka-igroteka' AND a.title = 'Игротека настольных игр'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'mafia'
WHERE o.slug = 'fishka-igroteka' AND a.title = 'Мафия по пятницам'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'argentinskoe-tango'
WHERE o.slug = 'milonga-komendant' AND a.title = 'Аргентинское танго'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'argentinskoe-tango'
WHERE o.slug = 'milonga-komendant' AND a.title = 'Танго для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'vokal'
WHERE o.slug = 'zvuk-komendant' AND a.title = 'Вокал для начинающих'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'gitara'
WHERE o.slug = 'zvuk-komendant' AND a.title = 'Гитара с нуля'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'obrazovanie'
WHERE o.slug = 'progress-komendant' AND a.title = 'Робототехника для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'obrazovanie'
WHERE o.slug = 'progress-komendant' AND a.title = 'Программирование для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'goncharnoe-delo'
WHERE o.slug = 'glina-komendant' AND a.title = 'Гончарный круг для новичков'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'keramika'
WHERE o.slug = 'glina-komendant' AND a.title = 'Керамика своими руками'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'hokkey'
WHERE o.slug = 'led-komendant' AND a.title = 'Детская хоккейная секция'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'futbol'
WHERE o.slug = 'futbol-komendant' AND a.title = 'Футбол для детей'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

INSERT INTO activity_taxonomies (activity_id, taxonomy_id)
SELECT a.id, t.id FROM activities a
JOIN organizations o ON o.id = a.organization_id
JOIN taxonomies t ON t.slug = 'rukodelie'
WHERE o.slug = 'uyut-komendant' AND a.title = 'Рукоделие и вязание'
ON CONFLICT (activity_id, taxonomy_id) DO NOTHING;

-- Расписания (weekday: 0 = понедельник, 6 = воскресенье)
INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '20:00'::time, '21:30'::time, 12, 7, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'sportkomendant' AND a.title = 'Волейбол для взрослых'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '20:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 4, '20:00'::time, '21:30'::time, 12, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'sportkomendant' AND a.title = 'Волейбол для взрослых'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 4 AND s.start_time = '20:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 2, '17:00'::time, '18:00'::time, 14, 9, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'sportkomendant' AND a.title = 'Баскетбол для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 2 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5, '11:00'::time, '12:30'::time, 8, 5, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'akvarel-komendant' AND a.title = 'Рисование акварелью'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 5 AND s.start_time = '11:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 3, '18:00'::time, '20:00'::time, 8, 8, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'akvarel-komendant' AND a.title = 'Живопись маслом'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 3 AND s.start_time = '18:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5, '12:00'::time, '16:00'::time, 20, 20, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'fishka-igroteka' AND a.title = 'Игротека настольных игр'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 5 AND s.start_time = '12:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 4, '19:00'::time, '22:00'::time, 16, 6, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'fishka-igroteka' AND a.title = 'Мафия по пятницам'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 4 AND s.start_time = '19:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 2, '19:00'::time, '20:30'::time, 12, 4, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'milonga-komendant' AND a.title = 'Аргентинское танго'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 2 AND s.start_time = '19:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 0, '19:00'::time, '20:00'::time, 12, 8, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'milonga-komendant' AND a.title = 'Танго для начинающих'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 0 AND s.start_time = '19:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 2, '17:00'::time, '18:00'::time, 6, 3, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'zvuk-komendant' AND a.title = 'Вокал для начинающих'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 2 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5, '16:00'::time, '17:00'::time, 5, 2, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'zvuk-komendant' AND a.title = 'Гитара с нуля'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 5 AND s.start_time = '16:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '16:00'::time, '17:30'::time, 10, 10, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'progress-komendant' AND a.title = 'Робототехника для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '16:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 3, '16:00'::time, '17:30'::time, 10, 7, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'progress-komendant' AND a.title = 'Программирование для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 3 AND s.start_time = '16:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '18:00'::time, '20:00'::time, 8, 6, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'glina-komendant' AND a.title = 'Гончарный круг для новичков'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '18:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 5, '11:00'::time, '13:00'::time, 8, 5, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'glina-komendant' AND a.title = 'Керамика своими руками'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 5 AND s.start_time = '11:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '17:00'::time, '18:00'::time, 12, 12, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'led-komendant' AND a.title = 'Детская хоккейная секция'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 4, '17:00'::time, '18:00'::time, 12, 10, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'led-komendant' AND a.title = 'Детская хоккейная секция'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 4 AND s.start_time = '17:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 1, '16:00'::time, '17:00'::time, 14, 11, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'futbol-komendant' AND a.title = 'Футбол для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 1 AND s.start_time = '16:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 4, '16:00'::time, '17:00'::time, 14, 14, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'futbol-komendant' AND a.title = 'Футбол для детей'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 4 AND s.start_time = '16:00'::time);

INSERT INTO schedules (activity_id, type, weekday, start_time, end_time, seats_total, seats_available, is_active)
SELECT a.id, 'RECURRING', 2, '18:00'::time, '19:30'::time, 10, 8, true
FROM activities a JOIN organizations o ON o.id = a.organization_id
WHERE o.slug = 'uyut-komendant' AND a.title = 'Рукоделие и вязание'
  AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.activity_id = a.id AND s.weekday = 2 AND s.start_time = '18:00'::time);
