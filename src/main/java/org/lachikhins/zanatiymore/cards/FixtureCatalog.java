// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.time.*;
import java.util.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

/** Test coordinates reproduce the supplied distances from the centre of Saint Petersburg. */
record FixtureCatalog(LocalDateTime now, List<Document> documents) {
    static final double LAT = 59.9386, LON = 30.324;

    private static Venue venue(JsonNode data, String id) {
        double arc = data.path("venues").required(id).required("distance_m").asDouble() / 6371000;
        double bearing = Math.toRadians(switch (id) {
            case "clay" -> 220;
            case "court" -> 45;
            case "near_rink" -> 330;
            case "far_rink" -> 80;
            case "exhibit" -> 270;
            case "museum" -> 125;
            default -> 170;
        });
        double lat = Math.toRadians(LAT);
        double y = Math.asin(Math.sin(lat)*Math.cos(arc) + Math.cos(lat)*Math.sin(arc)*Math.cos(bearing));
        double x = Math.atan2(Math.sin(bearing)*Math.sin(arc)*Math.cos(lat), Math.cos(arc)-Math.sin(lat)*Math.sin(y));
        return new Venue(id,"Санкт-Петербург","Условная площадка · "+id,Math.toDegrees(y),LON+Math.toDegrees(x),true);
    }

    private static LocalDateTime local(JsonNode value) {
        return OffsetDateTime.parse(value.asText()).atZoneSameInstant(ZONE).toLocalDateTime();
    }

    static FixtureCatalog load(JsonNode data, JsonNode overrides) {
        ObjectNode sessions = data.required("sessions").deepCopy();
        for (String action : List.of("replace_sessions","add_sessions"))
            overrides.path(action).fields().forEachRemaining(e -> sessions.set(e.getKey(),e.getValue()));
        List<Document> docs = new ArrayList<>();
        data.required("cards").fields().forEachRemaining(entry -> {
            String id = entry.getKey();
            JsonNode source = entry.getValue();
            String category = source.required("subcategory").asText();
            Map<String,Venue> places = new LinkedHashMap<>();
            List<Rule> rules = new ArrayList<>();
            List<Change> changes = new ArrayList<>();
            if (source.has("venue_id")) {
                String place = source.get("venue_id").asText();
                places.put(place, venue(data,place));
            }
            sessions.fields().forEachRemaining(item -> {
                JsonNode s = item.getValue();
                if (!id.equals(s.required("card_id").asText())) return;
                String place = s.required("venue_id").asText();
                places.put(place,venue(data,place));
                var start = local(s.required("starts_at"));
                var end = local(s.required("ends_at"));
                String date = start.toLocalDate().toString();
                String last = s.hasNonNull("last_admission_at") ? local(s.get("last_admission_at")).toLocalTime().toString() : "";
                rules.add(new Rule(item.getKey(),place,s.required("mode").asText(),date,date,List.of(),
                        start.toLocalTime().toString(),end.toLocalTime().toString(),!start.toLocalDate().equals(end.toLocalDate()),last));
                if ("cancelled".equals(s.path("status").asText())) changes.add(new Change(item.getKey()+"_"+date,null));
            });
            var card = new Card(LABELS.getOrDefault(category,"Вход по сеансам")+" · "+id,
                    "Демо · 15 декабря 2026, 18:30",category,"Разовое","Тестовый пример. Координаты условные.",
                    source.path("age_min").numberValue() == null ? null : source.get("age_min").asInt(),"",
                    source.path("price_kind").asText(),source.has("price_rub") ? source.get("price_rub").asInt() : null,
                    source.path("price_unit").asText(),"",List.of(),List.copyOf(places.values()),rules,changes);
            docs.add(new Document("demo-"+id,1,"published".equals(source.path("status").asText()),card));
        });
        return new FixtureCatalog(local(data.required("frozen_now")),List.copyOf(docs));
    }
}
