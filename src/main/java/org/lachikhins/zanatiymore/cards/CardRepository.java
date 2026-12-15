// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.util.List;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

@Repository
@RequiredArgsConstructor
class CardRepository {
    private final JdbcTemplate db;
    private final ObjectMapper mapper;

    private Card decode(String json) {
        try { return mapper.readValue(json,Card.class); }
        catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }

    List<Document> live() {
        return db.query("SELECT slug,published_version,published FROM leisure_cards WHERE published IS NOT NULL",
                (r,i)->new Document(r.getString(1),r.getLong(2),true,decode(r.getString(3))));
    }

    private static final String HAS_ACCESS = """
            (owner_id=? OR EXISTS (SELECT 1 FROM leisure_card_coowners
             WHERE card_slug=leisure_cards.slug AND user_id=?))
            """;

    List<Document> mine(long owner) {
        return db.query("SELECT slug,version,published IS NOT NULL,draft FROM leisure_cards WHERE "+HAS_ACCESS+" ORDER BY slug",
                (r,i)->new Document(r.getString(1),r.getLong(2),r.getBoolean(3),decode(r.getString(4))),owner,owner);
    }

    Long creator(String slug,boolean lock) {
        return db.query("SELECT owner_id FROM leisure_cards WHERE slug=?"+(lock?" FOR UPDATE":""),
                (r,i)->r.getLong(1),slug).stream().findFirst().orElse(null);
    }

    List<Coowner> coowners(String slug) {
        return db.query("""
                SELECT u.id,u.email FROM leisure_card_coowners c JOIN users u ON u.id=c.user_id
                WHERE c.card_slug=? ORDER BY u.email
                """,(r,i)->new Coowner(r.getLong(1),r.getString(2)),slug);
    }

    Long account(String email) {
        return db.query("SELECT id FROM users WHERE email=?",(r,i)->r.getLong(1),email)
                .stream().findFirst().orElse(null);
    }

    void grant(String slug,long id) {
        db.update("INSERT INTO leisure_card_coowners(card_slug,user_id) VALUES (?,?) ON CONFLICT DO NOTHING",slug,id);
    }

    void revoke(String slug,long id) {
        db.update("DELETE FROM leisure_card_coowners WHERE card_slug=? AND user_id=?",slug,id);
    }

    void create(String slug,long owner) {
        db.update("INSERT INTO leisure_cards(slug,owner_id,draft) VALUES (?,?,'{}')",slug,owner);
    }

    boolean update(long owner, Document d, String action) {
        // Serialize writes with access changes, then check membership in a fresh statement.
        creator(d.slug(),true);
        String json;
        try { json=mapper.writeValueAsString(d.card()); }
        catch (JsonProcessingException e) { throw new IllegalStateException(e); }
        return db.update("""
                UPDATE leisure_cards SET draft=?::jsonb,version=version+1,
                published=CASE ? WHEN 'publish' THEN ?::jsonb WHEN 'hide' THEN NULL ELSE published END,
                published_version=CASE ? WHEN 'publish' THEN version+1 WHEN 'hide' THEN NULL ELSE published_version END
                WHERE slug=? AND version=? AND
                """+HAS_ACCESS,json,action,json,action,d.slug(),d.version(),owner,owner)==1;
    }
}
