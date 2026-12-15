// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import java.util.HashSet;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ExamplesTest {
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
