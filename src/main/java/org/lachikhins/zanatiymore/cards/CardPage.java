// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import org.springframework.web.util.HtmlUtils;
import org.lachikhins.zanatiymore.common.exception.BadRequestException;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

final class CardPage {
    private static final DateTimeFormatter DATE=DateTimeFormatter.ofPattern("EE, d MMMM HH:mm",Locale.forLanguageTag("ru"));

    static String escape(String text) { return HtmlUtils.htmlEscape(Objects.toString(text,"")); }

    static String price(Card c) {
        if ("free".equals(c.priceKind())) return "Бесплатно";
        if (c.amount()==null || !("fixed".equals(c.priceKind()) || "from".equals(c.priceKind()))) return "";
        return ("from".equals(c.priceKind())?"от ":"")+c.amount()+" ₽ / "+switch(Objects.toString(c.unit(),"")) {
            case "person" -> "чел.";
            case "group" -> "группа";
            default -> "посещение";
        };
    }

    static String render(Document doc,String url,String selected) {
        return render(doc,url,selected,LocalDateTime.now(ZONE));
    }

    static String render(Document doc,String url,String selected,LocalDateTime now) {
        return render(doc,url,selected,now,null);
    }

    record Preview(long version,List<Slot> slots,String scheduleError,String html) {}

    static Preview preview(Document doc,LocalDateTime now) {
        List<Slot> slots=List.of();
        String error="";
        try {
            slots=upcoming(doc,now);
        } catch (BadRequestException e) { error=e.getMessage(); }
        return new Preview(doc.version(),slots,error,render(doc,null,null,slots,null));
    }

    private static List<Slot> upcoming(Document doc,LocalDateTime now) {
        return schedule(doc.card()).stream().filter(s->matches(s,now,LocalDateTime.MAX)).toList();
    }

    static String render(Document doc,String url,String selected,LocalDateTime now,String venueId) {
        List<Slot> slots;
        try { slots=upcoming(doc,now); }
        catch (BadRequestException e) { slots=List.of(); }
        return render(doc,url,selected,slots,venueId);
    }

    private static String render(Document doc,String url,String selected,List<Slot> slots,String venueId) {
        Card c=doc.card();
        Slot focus=slots.stream().filter(s->s.id().equals(selected)).findFirst().orElse(slots.isEmpty()?null:slots.get(0));
        Map<String,Venue> venues=new LinkedHashMap<>();
        if (c.venues()!=null) for (var v:c.venues()) if (v!=null) venues.put(v.id(),v);
        Venue place=focus==null?venues.getOrDefault(venueId,venues.values().stream().findFirst().orElse(null)):venues.get(focus.venue());
        var rows=new StringBuilder();
        var dates=new LinkedHashSet<LocalDate>();
        var calendar=new StringBuilder();
        var dayLabel=DateTimeFormatter.ofPattern("EE",Locale.forLanguageTag("ru"));
        var monthLabel=DateTimeFormatter.ofPattern("d MMM",Locale.forLanguageTag("ru"));
        if (selected!=null && (focus==null || !selected.equals(focus.id())))
            rows.append("<p>Выбранный сеанс больше недоступен. Расписание обновилось.</p>");
        if (slots.isEmpty()) rows.append("<p>Уточнить расписание</p>");
        for (Slot s:slots) {
            Venue v=venues.get(s.venue());
            if (v==null) continue;
            String time=DATE.format(s.start())+" – "+(s.start().toLocalDate().equals(s.end().toLocalDate())?
                    s.end().toLocalTime():DATE.format(s.end()));
            if ("open_window".equals(s.mode())) time="Свободное посещение · "+time+(s.last()==null?"":" · Вход до "+s.last().toLocalTime());
            if ("timed_entry".equals(s.mode())) time="Вход · "+time;
            LocalDate day=s.start().toLocalDate();
            String anchor="";
            if (dates.add(day)) {
                anchor=" id='day-"+day+"'";
                calendar.append("<a href='#day-").append(day).append("'")
                        .append(day.equals(focus.start().toLocalDate())?" class=active":"")
                        .append(">").append(dayLabel.format(day)).append("<small>")
                        .append(monthLabel.format(day)).append("</small></a>");
            }
            String row="<div"+anchor+" class='"+(s==focus?"active":"row")+"'><strong>"+time+"</strong><span>"
                    +addressOf(v)+"</span></div>";
            if (s==focus) rows.insert(0,row);
            else rows.append(row);
        }
        if (focus!=null) {
            var bars=new StringBuilder();
            for(var slot:dayAt(schedule(c),focus))
                bars.append(slot.start()).append("/").append(slot.end()).append(",");
            rows.insert(0,"<sea-day date='"+focus.start().toLocalDate()+"' bars='"+bars+"'></sea-day>");
        }
        StringBuilder photos=new StringBuilder();
        boolean demo=doc.slug().startsWith("demo-");
        var gallery=new StringBuilder();
        int index=0;
        if (c.photos()!=null) for (String photo:c.photos()) if (photoUrl(photo) || (demo && photo.matches("/sea-media/[a-zA-Z0-9-]+[.]jpg"))) {
            index++;
            String src=escape(photo);
            photos.append("<img id='photo-").append(index).append("' referrerpolicy=no-referrer ")
                    .append(index==1?"":"loading=lazy ").append("alt='Фото занятия ").append(index)
                    .append("' src=\"").append(src).append("\">");
            gallery.append("<a href='#photo-").append(index).append("'><img loading=lazy referrerpolicy=no-referrer alt='Фото ")
                    .append(index).append("' src=\"").append(src)
                    .append(org.lachikhins.zanatiymore.media.MediaService.managed(photo)?"/thumb":"").append("\"></a>");
        }
        if (photos.isEmpty()) photos.append("<div class=empty aria-label='Нет фотографии'>≈</div>");
        String logo=org.lachikhins.zanatiymore.media.MediaService.managed(c.logo())?
                "<img class=logo alt='Логотип организатора' src='"+escape(c.logo())+"/thumb'>":"";
        if (demo && c.logo()!=null && c.logo().matches("/sea-media/demo-[a-z]+[.]svg"))
            logo="<img class=logo alt='Логотип организатора' src='"+escape(c.logo())+"'>";
        String contact=web(c.contact())?"<a class=active rel='noopener noreferrer' target=_blank href=\""
                +escape(c.contact())+"\">Связаться с организатором ↗</a>":"";
        String address=place==null?"":addressOf(place);
        if (url==null && (place==null || blank(place.address()))) address="Адрес пока не указан";
        if (place!=null && point(place.lat(),place.lon()) && place.confirmed() && !doc.slug().startsWith("demo-"))
            address+="<a target=_blank rel=noreferrer href='https://yandex.ru/maps/?rtext=~"+place.lat()+","+place.lon()+"'>Маршрут ↗</a>";
        String head=url==null || doc.slug().startsWith("demo-")?"<meta name=robots content=noindex>":
                "<link rel=canonical href=\""+escape(url)+"\">";
        return """
            <!doctype html><html lang=ru><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
            <title>%s · Море занятий</title>%s<style>
            *{box-sizing:border-box}
            :root{color-scheme:dark;--accent:linear-gradient(175deg,#9756ff,#6c37f7 55%%,#5021ed);
            --panel:linear-gradient(155deg,#628fcc42,#24599333);--edge:1px solid #a4d0ff57}
            body{margin:auto;max-width:1520px;padding:20px;color:#f7fbff;font:16px/1.38 "Segoe UI",sans-serif;
            background:radial-gradient(ellipse at 65%% 0,#1b4179,#0d3265 55%%,#05234e) fixed;overflow-wrap:anywhere}
            a,.active,.row,article,aside,.empty{display:block;color:white;text-decoration:none;padding:14px;border:var(--edge);
            background:#10326052;border-radius:12px;margin:6px 0}
            .active,a:hover{background:var(--accent);border-color:#c49cff99;box-shadow:inset 0 1px 5px #ffffff30,0 3px 9px #0a0a563d}
            .active span,.active small{color:white}
            header{display:flex;align-items:center;gap:24px;margin-bottom:24px}b{color:#56ece5;font-size:21px}
            main,section{display:grid;grid-template-columns:40fr 34fr 26fr;gap:22px;align-items:start}
            section{grid-template-columns:2fr 1fr;margin-top:18px}h1{font-size:clamp(28px,3vw,46px);line-height:1.13;margin:16px 0}
            h2{margin-top:0;font-size:21px}p{white-space:pre-line}figure{display:flex;overflow:auto;scroll-snap-type:x mandatory;margin:0}
            img,.empty{flex:none;width:100%%;height:250px;object-fit:cover;border-radius:18px;scroll-snap-align:start}
            .empty{display:grid;place-items:center;color:turquoise;font-size:110px;background:linear-gradient(35deg,#0f3782,#11718b)}
            span{display:block;color:#d4e7ff}em{display:inline-block;font-style:normal;padding:5px 12px;border-radius:24px;background:var(--accent);font-weight:600}
            @media(max-width:800px){main,section{display:block}body{padding:12px}header{justify-content:space-between;margin-bottom:12px}
            aside,article,figure{margin-bottom:14px}img,.empty{height:185px}}
            html{scroll-padding-top:12px}main>*,section>*{min-width:0}header{border-bottom:1px solid #ffffff36;padding-bottom:12px}
            header a{margin-left:auto}nav{display:flex;gap:8px;overflow:auto;scrollbar-width:thin}
            nav a{white-space:nowrap;min-width:78px;text-align:center;padding:8px 14px;border-radius:12px}
            nav small{display:block;color:#ceebff}article div:target{outline:2px solid #5befde}
            article,aside{background:var(--panel);box-shadow:inset 0 1px #ffffff12,0 8px 18px #01143638}
            article div.active{background:linear-gradient(110deg,#5b35bac9,#334eb0aa,#5435afba);border-color:#b784ff}
            article .row{background:#12366155;border-color:#94caff33}
            a:focus-visible{outline:2px solid #6afff8;outline-offset:-2px}
            article div{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:center}
            .facts{display:flex;flex-wrap:wrap;gap:8px}.facts span:not(:empty){padding:9px 14px;border-radius:12px;
            border:1px solid #ffffff36;background:#06235552}.tabs{border-bottom:1px solid #ffffff36;margin-top:16px}
            .tabs a{border:0;background:transparent}.tabs a:hover{background:#7551ea}
            @media(max-width:800px){article div{display:block}nav a{min-width:64px;font-size:14px;padding:8px}
            header span{display:none}header b{font-size:18px}header a{padding:9px}article{padding:12px}}
            h1{letter-spacing:-.025em}main h2{font-weight:500}
            header{gap:18px;margin:0 0 16px;padding:0 0 12px}header b{display:flex;align-items:center;color:white;line-height:1;font-size:20px}
            header b:before{content:'';width:38px;height:42px;background:url(/sea-media/brand.svg) center/contain no-repeat;margin-right:8px}
            header span{font-size:13px;max-width:220px;border-left:1px solid #ffffff50;padding-left:16px}
            header a{padding:9px 22px;border-radius:12px}header a:last-child{margin-left:0}
            main{margin:22px 0}figure{border-radius:16px;box-shadow:0 0 0 1px #acd5ff73,0 6px 16px #01173555}
            main img{height:auto;aspect-ratio:2/1}h1{font-size:clamp(28px,3vw,42px)}
            .facts span:not(:empty){text-align:center;flex:auto;background:#06255266}
            .tabs a[href="#schedule"]{background:var(--accent)}
            body:has(#about:target,#photos:target) .tabs a[href="#schedule"]{background:transparent}
            body:has(#about:target) .tabs a[href="#about"],body:has(#photos:target) .tabs a[href="#photos"]{background:var(--accent)}
            article div{padding:9px 14px;border-radius:12px}article nav a{flex:auto}
            @media(max-width:800px){header{gap:6px}header a{padding:8px 10px;font-size:14px}header a:last-child:not(:only-of-type){display:none}
            main img{height:clamp(145px,49vw,260px)}main{margin:10px 0}h1{margin:10px 0}h2{font-size:18px}
            .facts span:not(:empty){font-size:14px;padding:8px}article nav a{min-width:54px;padding:6px}.tabs{margin-top:8px}}
            main .logo{width:44px;height:44px;border-radius:50%%;vertical-align:middle;margin-right:10px}
            figure img{flex:0 0 100%%;min-width:0}figure{scrollbar-color:#a6c2ff #154882}
            .gallery a{min-width:76px;padding:3px;flex:none}.gallery img{display:block;width:72px;height:48px;border-radius:8px}
            .gallery a:focus-visible{outline:2px solid turquoise}
            </style><script defer src="/sea-media/day.js"></script></head><body><header><b>Море<br>занятий</b><span>Найди, чем заняться рядом и в удобное время</span>%s</header>
            <main><div><figure id="photos">%s</figure>%s</div><div><em>%s</em><h1>%s</h1><h2>%s</h2>
            <p class=facts><span>%s</span><span>%s</span><span>%s</span></p><strong>%s</strong></div>
            <aside>%s%s</aside></main>
            <nav class=tabs><a href="#about">Описание</a><a href="#schedule">Расписание</a><a href="#photos">Фото</a></nav>
            <section><article id="schedule"><h2>Расписание занятий</h2><span>Московское время</span>
            <nav aria-label="Дни занятий">%s</nav>%s</article>
            <article id="about"><h2>О занятии</h2><p>%s</p></article></section></body></html>
            """.formatted(escape(c.title()),head,url==null?"Предпросмотр":"<a class=active href='/'>← На карту</a><a href='/editor'>Организаторам</a>",photos,
                index>1?"<nav class=gallery aria-label='Выбрать фото'>"+gallery+"</nav>":"",
                LABELS.getOrDefault(Objects.toString(c.category(),""),"Занятие"),
                blank(c.title())?"Занятие без названия":escape(c.title()),logo+(blank(c.organizer())?"Организатор не указан":escape(c.organizer())),
                c.age()==null?"":c.age()+"+",escape(c.level()),escape(c.format()),price(c),address,contact,calendar,rows,
                blank(c.description())?"Описание пока не добавлено":escape(c.description()));
    }
    private static String addressOf(Venue v) {
        String area=blank(v.district())?"":v.district().strip().replaceFirst("(?iu)\\s+район$","")+" район, ";
        return escape(v.city())+", "+escape(area)+escape(v.address());
    }
}
