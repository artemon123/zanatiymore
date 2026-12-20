// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import org.lachikhins.zanatiymore.common.exception.BadRequestException;

import java.net.URI;
import java.time.*;
import java.util.*;
import java.util.function.ToDoubleFunction;

public final class Catalog {
    static final ZoneId ZONE = ZoneId.of("Europe/Moscow");
    static final Map<String,Set<String>> SECTIONS = Map.of(
            "sport",Set.of("volleyball","hockey","football","yoga","basketball","swimming","tennis","climbing","sportOther"),
            "clubs",Set.of("club","drawing","music","chess","photography","ceramics","cooking","clubsOther"),
            "excursion",Set.of("walkingTour","historyTour","boatTour","excursionOther"),
            "exhibition",Set.of("photoShow","modernArt","paintingShow","exhibitionOther"),
            "theater",Set.of("dramaPlay","comedyPlay","puppetPlay","theaterOther"),
            "masterclass",Set.of("potteryClass","artClass","cookingClass","masterclassOther"),
            "children",Set.of("kidsSport","kidsArt","robotics","kidsDance","earlyLearning","kidsScience","childrenOther"));
    // Older cards and saved searches use these section IDs as individual categories.
    static final Set<String> EVENT_SECTIONS=Set.of("excursion","exhibition","theater","masterclass");

    static String illustration(String category) {
        return switch(category) {
            case "sportOther" -> "yoga";
            case "clubsOther" -> "club";
            case "childrenOther" -> "kidsArt";
            case "masterclassOther" -> "ceramics";
            case "artClass" -> "drawing";
            case "cookingClass" -> "cooking";
            default -> parentCategory(category);
        };
    }

    private static String parentCategory(String category) {
        for (String section:EVENT_SECTIONS)
            if (SECTIONS.get(section).contains(category)) return section;
        return category;
    }

    private static void includeCategory(Set<String> result,String id) {
        result.add(id);
        result.addAll(SECTIONS.getOrDefault(id,Set.of()));
    }

    static final List<String> DIRECTIONS = List.of("N","NE","E","SE","S","SW","W","NW");
    static final Map<String,String> LABELS = Map.ofEntries(
            Map.entry("sportOther","Спорт · Другие"),
            Map.entry("clubsOther","Кружки · Другие"),
            Map.entry("excursionOther","Экскурсии · Другие"),
            Map.entry("exhibitionOther","Выставки · Другие"),
            Map.entry("theaterOther","Театры · Другие"),
            Map.entry("masterclassOther","Мастер-классы · Другие"),
            Map.entry("childrenOther","Для детей · Другие"),
            Map.entry("walkingTour","Пешеходные"),
            Map.entry("historyTour","Исторические"),
            Map.entry("boatTour","Водные"),
            Map.entry("photoShow","Фотовыставки"),
            Map.entry("modernArt","Современное искусство"),
            Map.entry("paintingShow","Живопись"),
            Map.entry("dramaPlay","Драма"),
            Map.entry("comedyPlay","Комедия"),
            Map.entry("puppetPlay","Кукольные"),
            Map.entry("potteryClass","Гончарные"),
            Map.entry("artClass","Художественные"),
            Map.entry("cookingClass","Кулинарные"),
            Map.entry("volleyball","Волейбол"), Map.entry("hockey","Хоккей"),
            Map.entry("football","Футбол"), Map.entry("yoga","Йога"),
            Map.entry("club","Клубы"), Map.entry("drawing","Рисование"), Map.entry("music","Музыка"),
            Map.entry("excursion","Экскурсии"), Map.entry("exhibition","Выставки"),
            Map.entry("theater","Театры"), Map.entry("masterclass","Мастер-классы"),
            Map.entry("basketball","Баскетбол"),
            Map.entry("swimming","Плавание"),
            Map.entry("tennis","Теннис"),
            Map.entry("climbing","Скалолазание"),
            Map.entry("chess","Шахматы"),
            Map.entry("photography","Фотография"),
            Map.entry("ceramics","Керамика"),
            Map.entry("cooking","Кулинария"),
            Map.entry("robotics","Робототехника"),
            Map.entry("kidsDance","Танцы"),
            Map.entry("earlyLearning","Раннее развитие"),
            Map.entry("kidsScience","Наука и опыты"),
            Map.entry("kidsSport","Детский спорт"), Map.entry("kidsArt","Творческие студии"));

    public record Venue(String id, String city, String address, Double lat, Double lon, boolean confirmed, String district) {
        public Venue(String id, String city, String address, Double lat, Double lon, boolean confirmed) {
            this(id,city,address,lat,lon,confirmed,null);
        }
    }
    public record Rule(String id, String venue, String mode, String date, String through,
                       List<Integer> days, String start, String end, boolean overnight, String last) {}
    public record Change(String source, Rule replacement) {}
    public record Card(String title, String organizer, String category, String format, String description,
                       Integer age, String level, String priceKind, Integer amount, String unit,
                       String contact, List<String> photos, List<Venue> venues, List<Rule> rules,
                       List<Change> changes,String logo) {
        public Card(String title,String organizer,String category,String format,String description,
                    Integer age,String level,String priceKind,Integer amount,String unit,String contact,
                    List<String> photos,List<Venue> venues,List<Rule> rules,List<Change> changes) {
            this(title,organizer,category,format,description,age,level,priceKind,amount,unit,contact,
                    photos,venues,rules,changes,null);
        }
    }
    public record Document(String slug, long version, boolean published, Card card, Long profileId) {
        public Document(String slug,long version,boolean published,Card card){this(slug,version,published,card,null);}
    }
    public record Coowner(long id,String email) {}
    public record Contact(long id,String email,String name,String phone,String role) {}
    public record Access(boolean canManage,List<Coowner> coowners,List<Contact> team) {}
    public record Slot(String id, String venue, String mode, LocalDateTime start, LocalDateTime end,
                       LocalDateTime last) {}
    public record Query(List<String> categories, Double lat, Double lon, Integer radius,
                        LocalDateTime from, LocalDateTime until, Integer age, String priceKind,
                        String format, String level, Integer maxPrice, String preset,
                        String text, String district, LocalTime timeFrom, LocalTime timeTo,
                        String mode, String unit, String city, String sort, String direction) {}
    public record Hit(String slug, Card card, Venue venue, Double distance, List<Slot> slots, List<Slot> timeline) {}

    static boolean blank(String s) { return s == null || s.isBlank(); }

    static boolean web(String url) {
        try {
            var uri = URI.create(url);
            return uri.getHost()!=null && Set.of("https","http").contains(uri.getScheme()) && uri.getUserInfo()==null;
        } catch (RuntimeException e) { return false; }
    }

    static void require(boolean valid, String message) {
        if (!valid) throw new BadRequestException(message);
    }

    static boolean point(Double lat, Double lon) {
        return lat!=null && lon!=null && Math.abs(lat)<=90 && Math.abs(lon)<=180;
    }

    static void validate(Card c) {
        require(c!=null && !blank(c.title) && !blank(c.description) && !blank(c.organizer)
                && !blank(c.category) && LABELS.containsKey(c.category), "Заполните название, организатора, категорию и описание");
        require(blank(c.contact) || web(c.contact), "Укажите публичную ссылку с https:// или http://");
        require(c.photos!=null && c.photos.size()<=10 && c.photos.stream().allMatch(Catalog::photoUrl),
                "Добавьте до 10 фотографий и проверьте ссылки");
        require(c.age==null || c.age>=0 && c.age<=120, "Проверьте возраст");
        require(List.of("unknown","free","fixed","from").contains(Objects.toString(c.priceKind,""))
                && ("unknown".equals(c.priceKind) || "free".equals(c.priceKind)
                || c.amount!=null && c.amount>0 && List.of("person","group","visit").contains(Objects.toString(c.unit,""))),
                "Проверьте цену и единицу оплаты");
        require(c.venues!=null && !c.venues.isEmpty(), "Добавьте площадку");
        var ids = new HashSet<String>();
        for (var v:c.venues) {
            require(v!=null && !blank(v.id) && ids.add(v.id) && !blank(v.city) && !blank(v.address)
                    && point(v.lat,v.lon) && v.confirmed, "Проверьте город, адрес и подтвердите координаты");
        }
        schedule(c);
    }

    static boolean photoUrl(String value) {
        return org.lachikhins.zanatiymore.media.MediaService.managed(value)||web(value);
    }

    static List<Slot> schedule(Card c) {
        Map<String,Slot> slots = new HashMap<>();
        try {
            var ids = new HashSet<String>();
            for (Rule r:c.rules) {
                require(ids.add(r.id), "Правила расписания повторяются");
                expand(r,c,slots);
            }
            var originals = new HashSet<>(slots.keySet());
            for (var change:c.changes) {
                require(originals.remove(change.source), "Исключение не относится к исходному сеансу");
                slots.remove(change.source);
                if (change.replacement!=null) {
                    var r = change.replacement;
                    require(r.days.isEmpty() && ids.add(r.id), "Для переноса нужна отдельная дата");
                    expand(r,c,slots);
                }
            }
        } catch (DateTimeException | NullPointerException e) {
            throw new BadRequestException("Проверьте даты и время расписания");
        }
        return slots.values().stream().sorted(Comparator.comparing(Slot::start)).toList();
    }

    private static void expand(Rule r, Card c, Map<String,Slot> slots) {
        require(!blank(r.id) && c.venues.stream().anyMatch(v->v.id.equals(r.venue))
                && Set.of("fixed_start","open_window","timed_entry").contains(r.mode), "Проверьте площадку и тип сеанса");
        var first = LocalDate.parse(r.date);
        var limit = r.days.isEmpty() ? first : LocalDate.parse(r.through);
        require(!limit.isBefore(first) && !limit.isAfter(first.plusYears(1))
                && r.days.stream().allMatch(d->d>=1 && d<=7), "Проверьте период серии (до года)");
        int count = slots.size();
        for (var day=first; !day.isAfter(limit); day=day.plusDays(1)) {
            if (!r.days.isEmpty() && !r.days.contains(day.getDayOfWeek().getValue())) continue;
            var start=day.atTime(LocalTime.parse(r.start));
            var end=day.plusDays(r.overnight?1:0).atTime(LocalTime.parse(r.end));
            require(start.isBefore(end),"Конец должен быть позже начала");
            LocalDateTime last=null;
            if ("open_window".equals(r.mode) && !blank(r.last)) {
                last=day.atTime(LocalTime.parse(r.last));
                if (last.isBefore(start) && r.overnight) last=last.plusDays(1);
                require(!last.isBefore(start) && last.isBefore(end),"Последний вход вне интервала");
            }
            String id=r.id+"_"+day;
            slots.put(id,new Slot(id,r.venue,r.mode,start,end,last));
        }
        require(slots.size()>count,"В периоде нет выбранных дней");
    }

    static boolean matches(Slot slot, LocalDateTime from, LocalDateTime until) {
        if (!from.isBefore(until) || !slot.start.isBefore(until)) return false;
        if (!"open_window".equals(slot.mode)) return !slot.start.isBefore(from);
        return slot.end.isAfter(from) && (slot.last==null || from.isBefore(slot.last.plusMinutes(1)));
    }

    static double distance(double lat, double lon, Venue v) {
        double a=Math.pow(Math.sin(Math.toRadians(v.lat-lat)/2),2)
                + Math.cos(Math.toRadians(lat))*Math.cos(Math.toRadians(v.lat))
                * Math.pow(Math.sin(Math.toRadians(v.lon-lon)/2),2);
        return 12742000*Math.asin(Math.sqrt(Math.min(1,a)));
    }

    static List<Slot> dayAt(List<Slot> slots,Slot focus) {
        if(focus==null) return List.of();
        var day=focus.start.toLocalDate();
        return slots.stream().filter(s->s.venue.equals(focus.venue) &&
                s.start.isBefore(day.plusDays(1).atStartOfDay()) && s.end.isAfter(day.atStartOfDay())).toList();
    }

    static List<Hit> search(List<Document> docs, Query q, LocalDateTime now, ToDoubleFunction<Venue> meters) {
        Set<String> categories=new HashSet<>();
        if(q.categories!=null) for(String id:q.categories) {
            if ("events".equals(id)) {
                EVENT_SECTIONS.forEach(section->includeCategory(categories,section));
                categories.add("admission_example");
            } else if(!blank(id)) includeCategory(categories,id);
        }
        var from=q.from==null || q.from.isBefore(now)?now:q.from;
        var until=q.until==null?LocalDateTime.MAX:q.until;
        if ("hour".equals(q.preset)) until=now.plusHours(1);
        if (Set.of("today","tomorrow","evening").contains(Objects.toString(q.preset,""))) {
            var day=now.toLocalDate().plusDays("tomorrow".equals(q.preset)?1:0);
            var start=day.atTime(q.timeFrom!=null?q.timeFrom:LocalTime.MIDNIGHT);
            if ("evening".equals(q.preset) && start.getHour()<18) start=day.atTime(18,0);
            until=q.timeTo==null?day.plusDays(1).atStartOfDay():day.atTime(q.timeTo);
            require(start.isBefore(until),"Конец интервала должен быть позже начала");
            from=now.isAfter(start)?now:start;
        }
        boolean strict=q.from!=null || q.until!=null || !blank(q.preset) || !blank(q.mode);
        String priceUnit=blank(q.unit)?"person":q.unit;
        var terms=normalize(q.text).split("\\s+");
        var hits=new ArrayList<Hit>();
        for (var doc:docs) {
            if (!doc.published) continue;
            Card c=doc.card;
            if (!categories.isEmpty() && !categories.contains(c.category)
                    || q.age!=null && (c.age==null || c.age>q.age)
                    || !blank(q.priceKind) && !q.priceKind.equals(c.priceKind)
                    || !blank(q.level) && !q.level.equals(c.level)
                    || !blank(q.format) && !q.format.equals(c.format)
                    || q.maxPrice!=null && !"free".equals(c.priceKind) && !("fixed".equals(c.priceKind)
                    && priceUnit.equals(c.unit) && c.amount<=q.maxPrice)) continue;
            var slots=schedule(c);
            for (Venue v:c.venues) {
                if (!blank(q.city) && !normalize(v.city).equals(normalize(q.city))) continue;
                if (!blank(q.district) && !district(v.district).equals(district(q.district))) continue;
                if (!blank(q.direction) && !q.direction.equals(direction(v))) continue;
                if (!blank(q.text)) {
                    var searchable=normalize(String.join(" ",c.title,c.organizer,c.description,
                            LABELS.getOrDefault(c.category,""),LABELS.getOrDefault(parentCategory(c.category),""),v.city,v.address,Objects.toString(v.district,"")));
                    if (Arrays.stream(terms).anyMatch(t->!searchable.contains(t))) continue;
                }
                Double distance=meters==null?null:meters.applyAsDouble(v);
                if (q.radius!=null && (distance==null || distance>q.radius+1e-6)) continue;
                var matching=new ArrayList<Slot>();
                for (Slot slot:slots)
                    if (v.id.equals(slot.venue) && (blank(q.mode)||q.mode.equals(slot.mode))
                            && matches(slot,from,until)) matching.add(slot);
                if (!matching.isEmpty() || !strict && c.rules.isEmpty())
                    hits.add(new Hit(doc.slug,c,v,distance,matching,dayAt(slots,matching.isEmpty()?null:matching.get(0))));
            }
        }
        if ("distance".equals(q.sort)) hits.sort(Comparator.comparing(Hit::distance,Comparator.nullsLast(Double::compare)));
        if ("price".equals(q.sort)) hits.sort(Comparator.comparingInt(h->
                "free".equals(h.card.priceKind)?0:"fixed".equals(h.card.priceKind)&&priceUnit.equals(h.card.unit)
                        ?h.card.amount:Integer.MAX_VALUE));
        if ("time".equals(q.sort)) hits.sort(Comparator.comparing(h->h.slots.isEmpty()?LocalDateTime.MAX:h.slots.get(0).start));
        return hits;
    }

    static String normalize(String value) {
        return Objects.toString(value,"").strip().toLowerCase(Locale.ROOT).replace('ё','е');
    }

    static String district(String name) {
        return normalize(name).replaceFirst("\\s+район$","");
    }

    // Bearing from the city centre, independent of the selected radius origin.
    static String direction(Venue venue) {
        double north=venue.lat()-59.9386;
        double east=(venue.lon()-30.324)*Math.cos(Math.toRadians(59.9386));
        if(north==0 && east==0)return "";
        int sector=(int)Math.floor((Math.toDegrees(Math.atan2(east,north))+382.5)/45);
        return DIRECTIONS.get(sector%8);
    }
}
