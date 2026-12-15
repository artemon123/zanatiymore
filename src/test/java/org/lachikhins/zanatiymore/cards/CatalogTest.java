// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import com.fasterxml.jackson.databind.*;

import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.*;
import java.nio.file.Path;
import java.time.*;
import java.util.*;
import java.util.stream.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

class CatalogTest {
    static final JsonNode FIXTURE;
    static {
        try {
            FIXTURE=new ObjectMapper().readTree(Path.of("more-zanyatiy-start-kit/fixtures.json").toFile());
        } catch (Exception e) { throw new ExceptionInInitializerError(e); }
    }

    static Stream<Arguments> cases() {
        return StreamSupport.stream(FIXTURE.get("cases").spliterator(),false)
                .map(c->Arguments.of(c.get("id").asText(),c));
    }

    static List<String> strings(JsonNode n) {
        return StreamSupport.stream(n.spliterator(),false).map(JsonNode::asText).sorted().toList();
    }

    static LocalDateTime time(JsonNode n) {
        return n.isTextual()?OffsetDateTime.parse(n.asText()).atZoneSameInstant(ZONE).toLocalDateTime():null;
    }

    static Venue venue(String id) { return new Venue(id,"СПб",id,59.9,30.3,true); }

    @ParameterizedTest(name="{0}")
    @MethodSource("cases")
    void fixture(String name,JsonNode test) {
        var q=test.get("query");
        var query=new Query(strings(q.path("subcategories")),null,null,q.get("radius_m").asInt(),
                time(q.path("from")),time(q.path("until")),q.has("age")?q.get("age").asInt():null,
                q.path("price_kind").asText(null),null,null,null,null,
                null,null,null,null,null,null,null,null,null);
        var fixture=FixtureCatalog.load(FIXTURE,test.path("overrides"));
        var hits=search(fixture.documents(),query,fixture.now(),v->{
            double meters=distance(FixtureCatalog.LAT,FixtureCatalog.LON,v);
            assertEquals(FIXTURE.get("venues").get(v.id()).get("distance_m").asDouble(),meters,1e-6);
            return meters;
        });
        assertEquals(strings(test.get("expected_session_ids")),hits.stream().flatMap(h->h.slots().stream())
                .map(s->s.id().split("_")[0]).sorted().toList());
        assertEquals(strings(test.get("expected_unscheduled_card_ids")),hits.stream().filter(h->h.slots().isEmpty())
                .map(h->h.slug().substring("demo-".length())).sorted().toList());
    }

    private List<Hit> filter(String json) throws Exception {
        var q = new ObjectMapper().findAndRegisterModules().readValue(json,Query.class);
        var data=FixtureCatalog.load(FIXTURE,FIXTURE.path("overrides"));
        return search(data.documents(),q,data.now(),v->distance(FixtureCatalog.LAT,FixtureCatalog.LON,v));
    }

    @Test void dayAndTimeUseLocalCalendar() throws Exception {
        var hits=filter("""
                {"preset":"tomorrow","timeFrom":"19:00","timeTo":"20:00","text":"ХОККЕЙ"}
                """);
        assertEquals(List.of("near_rink"),hits.stream().map(h->h.venue().id()).toList());
        assertTrue(filter("""
                {"preset":"today","timeTo":"19:00","categories":["volleyball"]}
                """).isEmpty());
    }

    @Test void addressAndSessionMustBelongToOneVenue() throws Exception {
        assertTrue(filter("""
                {"text":"хоккей near_rink","preset":"today"}
                """).isEmpty());
        assertEquals("far_rink",filter("""
                {"text":"хоккей far_rink","preset":"today"}
                """).get(0).venue().id());
    }

    @Test void comparablePriceAndMode() throws Exception {
        assertTrue(filter("""
                {"maxPrice":1800,"unit":"group"}
                """).isEmpty());
        assertEquals("demo-C",filter("""
                {"maxPrice":1800,"unit":"person","mode":"fixed_start"}
                """).get(0).slug());
        assertEquals("demo-X",filter("""
                {"mode":"open_window","preset":"evening"}
                """).get(0).slug());
    }

    @Test void distanceSortingUsesMatchingVenue() throws Exception {
        assertEquals(List.of("demo-C","demo-V"),filter("""
                {"sort":"distance","preset":"hour","categories":["volleyball","masterclass"]}
                """).stream().map(Hit::slug).toList());
    }

    @Test void allThenSectionThenLeaf() throws Exception {
        assertEquals(8,filter("{}").size());
        assertEquals(3,filter("{\"categories\":[\"sport\"]}").size());
        assertEquals(2,filter("{\"categories\":[\"hockey\"]}").size());
        assertEquals(1,filter("{\"categories\":[\"sport\"],\"radius\":1200}").size());
        assertEquals(2,filter("{\"categories\":[\"sport\",\"masterclass\"],\"preset\":\"hour\",\"radius\":2000}").size());
    }

    @Test void compassAndDistanceUseDifferentOriginsButOneVenue() throws Exception {
        assertEquals("far_rink",filter("{\"direction\":\"E\",\"categories\":[\"hockey\"]}").get(0).venue().id());
        assertTrue(filter("{\"direction\":\"E\",\"categories\":[\"hockey\"],\"radius\":2000}").isEmpty());
        assertEquals("центральный",district(" Центральный район "));
        assertEquals("N",direction(new Venue("n","СПб","Север",60.1,30.324,true)));
        assertEquals("SW",direction(new Venue("sw","СПб","Юг",59.90,30.25,true)));
    }

    @Test void series() {
        var rule=new Rule("a","A","fixed_start","2026-12-15","2026-12-22",List.of(2),"23:30","01:00",true,null);
        var move=new Rule("b","B","fixed_start","2026-12-17",null,List.of(),"15:00","16:00",false,null);
        var changes=new ArrayList<Change>();
        var c=new Card("","","","","",null,"","",null,"","",List.of(),
                List.of(venue("A"),venue("B")),List.of(rule),changes);
        assertEquals(2,schedule(c).size());
        assertEquals(Instant.parse("2026-12-15T22:00:00Z"),schedule(c).get(0).end().atZone(ZONE).toInstant());
        changes.add(new Change("a_2026-12-15",move));
        assertEquals(List.of("B","A"),schedule(c).stream().map(Slot::venue).toList());
        changes.clear();
        assertEquals("a_2026-12-15",schedule(c).get(0).id());
        assertEquals(0,distance(59.9,30.3,venue("A")));
        assertEquals(111195,distance(58.9,30.3,venue("B")),1);
    }
}
