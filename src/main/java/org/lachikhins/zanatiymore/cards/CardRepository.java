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
        return db.query("SELECT slug,published_version,published,profile_id FROM leisure_cards WHERE published IS NOT NULL",
                (r,i)->new Document(r.getString(1),r.getLong(2),true,decode(r.getString(3)),r.getObject(4,Long.class)));
    }

    private static final String HAS_ACCESS = """
            (owner_id=? OR EXISTS (SELECT 1 FROM leisure_editors
             WHERE card_slug=leisure_cards.slug AND user_id=?))
            """;

    List<Document> mine(long owner) {
        return db.query("SELECT slug,version,published IS NOT NULL,draft,profile_id FROM leisure_cards WHERE "+HAS_ACCESS+" ORDER BY slug",
                (r,i)->new Document(r.getString(1),r.getLong(2),r.getBoolean(3),decode(r.getString(4)),r.getObject(5,Long.class)),owner,owner);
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

    List<Contact> contacts(String slug) {
        return db.query("""
            SELECT u.id,u.email,concat_ws(' ',u.first_name,u.last_name),u.phone,
                CASE WHEN u.id=c.owner_id THEN 'Владелец' WHEN a.invitation_hash IS NOT NULL THEN 'Приглашён'
                     WHEN a.user_id IS NOT NULL THEN 'Администратор' ELSE 'Совладелец карточки' END
            FROM leisure_cards c JOIN users u ON u.id=c.owner_id OR EXISTS(
                SELECT 1 FROM leisure_editors e WHERE e.card_slug=c.slug AND e.user_id=u.id)
                OR EXISTS(SELECT 1 FROM profile_admins x WHERE x.profile_id=c.profile_id AND x.user_id=u.id)
            LEFT JOIN profile_admins a ON a.profile_id=c.profile_id AND a.user_id=u.id
            WHERE c.slug=? ORDER BY u.email
            """,(r,i)->new Contact(r.getLong(1),r.getString(2),r.getString(3),r.getString(4),r.getString(5)),slug);
    }

    boolean invite(String slug,long id,String hash){
        return db.update("""
            INSERT INTO profile_admins(profile_id,user_id,invitation_hash,expires_at)
            SELECT profile_id,?,?,now()+interval '7 days' FROM leisure_cards WHERE slug=? AND profile_id IS NOT NULL
            ON CONFLICT(profile_id,user_id) DO UPDATE SET invitation_hash=excluded.invitation_hash,
                expires_at=excluded.expires_at WHERE profile_admins.invitation_hash IS NOT NULL
            """,id,hash,slug)==1;
    }

    boolean accept(long id,String hash){
        return db.update("""
            UPDATE profile_admins SET invitation_hash=NULL,expires_at=NULL
            WHERE user_id=? AND invitation_hash=? AND expires_at>now()
            """,id,hash)==1;
    }

    Long account(String email) {
        return db.query("SELECT id FROM users WHERE email=?",(r,i)->r.getLong(1),email)
                .stream().findFirst().orElse(null);
    }

    long profileCreator(long user,long profile,String name){
        var owners=db.query("""
            SELECT p.owner_id FROM leisure_profiles p WHERE p.id=? AND lower(p.name)=lower(btrim(?))
            AND (p.owner_id=? OR EXISTS (SELECT 1 FROM profile_admins a WHERE a.profile_id=p.id
                AND a.user_id=? AND a.invitation_hash IS NULL)) FOR UPDATE
            """,(r,i)->r.getLong(1),profile,name,user,user);
        require(!owners.isEmpty(),"Организация недоступна");
        return owners.get(0);
    }

    void attach(String slug,long profile){
        db.update("UPDATE leisure_cards SET profile_id=? WHERE slug=?",profile,slug);
    }

    void revoke(String slug,long id) {
        db.update("""
            DELETE FROM profile_admins WHERE user_id=? AND profile_id=(
                SELECT profile_id FROM leisure_cards WHERE slug=?)
            """,id,slug);
        db.update("DELETE FROM leisure_card_coowners WHERE card_slug=? AND user_id=?",slug,id);
    }

    void create(String slug,long owner) {
        db.update("INSERT INTO leisure_cards(slug,owner_id,draft) VALUES (?,?,'{}')",slug,owner);
    }

    boolean update(long owner, Document d, String action) {
        // Serialize writes with access changes, then check membership in a fresh statement.
        Long creator=creator(d.slug(),true);
        if(creator==null)return false;
        Long profile=db.queryForObject("SELECT profile_id FROM leisure_cards WHERE slug=?",Long.class,d.slug());
        String name=d.card().organizer();
        if(!creator.equals(owner)&&profile!=null){
            require(Boolean.TRUE.equals(db.queryForObject(
                    "SELECT lower(name)=lower(btrim(?)) FROM leisure_profiles WHERE id=?",Boolean.class,name,profile)),
                    "Изменить организацию может только владелец");
        }else if(!blank(name)){
            profile=db.queryForObject("""
                INSERT INTO leisure_profiles(owner_id,name) VALUES (?,btrim(?))
                ON CONFLICT(owner_id,lower(btrim(name))) DO UPDATE SET name=leisure_profiles.name RETURNING id
                """,Long.class,creator,name);
        }else if(profile!=null)require(false,"Укажите организацию");
        String json;
        try { json=mapper.writeValueAsString(d.card()); }
        catch (JsonProcessingException e) { throw new IllegalStateException(e); }
        return db.update("""
                UPDATE leisure_cards SET draft=?::jsonb,version=version+1,
                published=CASE ? WHEN 'publish' THEN ?::jsonb WHEN 'hide' THEN NULL ELSE published END,
                profile_id=?,
                published_profile_id=CASE ? WHEN 'publish' THEN ? WHEN 'hide' THEN NULL ELSE published_profile_id END,
                published_version=CASE ? WHEN 'publish' THEN version+1 WHEN 'hide' THEN NULL ELSE published_version END
                WHERE slug=? AND version=? AND
                """+HAS_ACCESS,json,action,json,profile,action,profile,action,d.slug(),d.version(),owner,owner)==1;
    }
}
