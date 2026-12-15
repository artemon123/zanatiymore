// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import org.junit.jupiter.api.Test;
import org.lachikhins.zanatiymore.common.exception.BadRequestException;
import java.time.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

class TestCardPages {
    private static final LocalDateTime NOW = LocalDateTime.of(2026,12,15,18,30);
    private static final Venue FIRST = new Venue("one","СПб","Первый",59.9,30.3,true);
    private static final Venue SECOND = new Venue("two","СПб","Второй",59.91,30.32,true);

    @Test void newDraftCanBePreviewedBeforeCoordinatesAndRequiredFieldsAreEntered() {
        var empty=new Card("","","","Регулярно","",null,"","unknown",null,"person","",List.of(),
                List.of(new Venue("new","Санкт-Петербург","",null,null,false)),List.of(),List.of());
        var result=CardPage.preview(new Document("draft",2,false,empty),NOW);
        assertEquals(2,result.version());
        assertTrue(result.html().contains("Занятие без названия"));
        assertTrue(result.html().contains("Адрес пока не указан"));
        assertTrue(result.html().contains("Описание пока не добавлено"));
        assertTrue(result.slots().isEmpty());
        assertEquals("",result.scheduleError());
        assertThrows(BadRequestException.class,()->validate(empty));
    }

    @Test void previewDistinguishesUnfinishedScheduleFromNoSessions() {
        var incomplete=new Rule("new","one","fixed_start","","",List.of(),"","",false,"");
        var draft=new Document("draft",3,false,card(List.of(incomplete),List.of()));
        var result=CardPage.preview(draft,NOW);
        assertFalse(result.scheduleError().isBlank());
        assertTrue(result.html().contains("Музей &lt;А&gt;"));
        assertTrue(result.slots().isEmpty());
        var valid=new Document("draft",4,false,card(List.of(EVENT),List.of()));
        assertEquals(schedule(valid.card()),CardPage.preview(valid,NOW).slots());
    }
    private static final Rule EVENT = new Rule("event","two","open_window","2026-12-15",null,
            List.of(),"10:00","20:00",false,"19:30");

    private Card card(List<Rule> rules, List<Change> changes) {
        return new Card("Музей <А>","Команда","exhibition","Событие","Описание",null,"","unknown",
                null,"","https://example.org",List.of(),List.of(FIRST,SECOND),rules,changes);
    }

    @Test void lastMinuteAndExpiredInterval() {
        Slot slot = schedule(card(List.of(EVENT), List.of())).get(0);
        assertTrue(matches(slot,NOW.plusHours(1).plusSeconds(59),NOW.plusHours(2)));
        assertFalse(matches(slot,NOW.plusMinutes(61),NOW.plusHours(2)));
        assertFalse(matches(slot,NOW,NOW.minusMinutes(1)));
    }

    @Test void cancelledOrUnknownSessionFallsBackToActualVenue() {
        var doc = new Document("museum",2,true,card(List.of(EVENT),List.of()));
        var html = CardPage.render(doc,"https://example.org/museum","gone",NOW);
        assertTrue(html.contains("Музей &lt;А&gt;"));
        assertTrue(html.contains("rel=canonical"));
        assertTrue(html.contains("Выбранный сеанс больше недоступен"));
        assertTrue(html.contains("Вход до 19:30"));
        assertTrue(html.contains("Второй"));
        assertFalse(html.contains("Первый"));
    }

    @Test void unknownScheduleKeepsVenueAndPrivatePreviewIsNotIndexed() {
        var doc = new Document("museum",1,false,card(List.of(),List.of()));
        var html = CardPage.render(doc,null,null,NOW,"two");
        assertTrue(html.contains("Уточнить расписание"));
        assertTrue(html.contains("Второй"));
        assertFalse(html.contains("Первый"));
        assertTrue(html.contains("noindex"));
        assertFalse(html.contains("rel=canonical"));
    }

    @Test void publicationRejectsForeignExceptionAndDuplicateCancellation() {
        var cancel = new Change("event_2026-12-15",null);
        assertThrows(BadRequestException.class,()->validate(card(List.of(),List.of(cancel))));
        assertThrows(BadRequestException.class,()->validate(card(List.of(EVENT),List.of(cancel,cancel))));
        assertTrue(schedule(card(List.of(EVENT),List.of(cancel))).isEmpty());
    }
}
