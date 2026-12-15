// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDateTime;
import java.util.HashSet;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ExamplesTest {
    @Test void primorskyDistrictIncludesNewVenuesWithSessions() throws Exception {
        var query=new ObjectMapper().readValue("{\"district\":\"Приморский\"}",Catalog.Query.class);
        var hits=Catalog.search(Examples.cards(),query,LocalDateTime.now(Catalog.ZONE),null);
        var points=new HashSet<String>();
        for(var hit:hits) {
            assertEquals("Приморский",hit.venue().district());
            if(!hit.slug().contains("-prim-")) continue;
            assertFalse(hit.slots().isEmpty(),hit.slug());
            assertTrue(points.add(hit.venue().lat()+","+hit.venue().lon()),hit.slug());
        }
        assertEquals(30,points.size());
    }

    @Test void scheduledActivitiesNearOuterMetroStations() throws Exception {
        var documents=Examples.cards();
        var now=LocalDateTime.now(Catalog.ZONE);
        var query=new ObjectMapper().readValue("{\"radius\":4000}",Catalog.Query.class);
        record Station(String name,double lat,double lon) {}
        for(var station:java.util.List.of(new Station("Парнас",60.066944,30.333889),
                new Station("Беговая",59.987222,30.202222),new Station("Рыбацкое",59.830833,30.500),
                new Station("Купчино",59.829444,30.375278),new Station("Проспект Ветеранов",59.841667,30.251667))) {
            var hits=Catalog.search(documents,query,now,v->Catalog.distance(station.lat(),station.lon(),v));
            assertTrue(hits.stream().filter(h->!h.slots().isEmpty()).count()>=2,station.name());
        }
    }

    @Test void otherBelongsOnlyToItsOwnSection() {
        Catalog.SECTIONS.forEach((section,topics)->{
            String other=section+"Other";
            assertTrue(topics.contains(other),section);
            assertEquals(1,Catalog.SECTIONS.values().stream().filter(items->items.contains(other)).count());
            assertTrue(Catalog.LABELS.get(other).endsWith("Другие"));
        });
    }

    @Test void eachTopicHasDistinctMappedExamplesAndCover() {
        var documents=Examples.cards();
        var slugs=new HashSet<String>();
        for (var doc:documents) {
            assertTrue(slugs.add(doc.slug()),doc.slug());
            assertTrue(doc.published());
            var card=doc.card();
            assertTrue(Catalog.LABELS.containsKey(card.category()));
            assertEquals(3,new HashSet<>(card.photos()).size());
            String html=CardPage.render(doc,null,null);
            assertTrue(html.contains("href='#photo-3'"));
            assertNotNull(getClass().getResource("/static"+card.logo()));
            assertTrue(html.contains(card.logo()));
            for (String photo:card.photos()) {
                assertNotNull(getClass().getResource("/static"+photo),photo);
                assertTrue(html.contains(photo));
            }
            assertTrue(card.venues().stream().anyMatch(v->v.confirmed() && Catalog.point(v.lat(),v.lon())));
            if (!card.rules().isEmpty()) assertFalse(Catalog.schedule(card).isEmpty(),doc.slug());
        }
        for (var topics:Catalog.SECTIONS.values()) for (String topic:topics) {
            assertEquals(3,documents.stream().filter(d->topic.equals(d.card().category()))
                    .map(d->d.card().photos().get(0)).distinct().count(),topic);
            assertNotNull(getClass().getResource("/static/sea-media/"+Catalog.illustration(topic)+".jpg"),topic);
        }
    }
}
