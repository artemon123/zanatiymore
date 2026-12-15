// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.media;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import org.lachikhins.zanatiymore.common.exception.BadRequestException;
import java.util.*;

@Repository
@RequiredArgsConstructor
public class MediaRepository {
    private final JdbcTemplate db;

    void reserve(UUID id,long user,String kind) {
        db.update("INSERT INTO media_assets(id,uploader_id,kind,state) VALUES (?,?,?,'uploading')",id,user,kind);
    }

    @Transactional
    public void finish(UUID id,long user,boolean avatar) {
        if (avatar) clearAvatar(user);
        if (db.update("UPDATE media_assets SET state='ready',in_draft=?,touched_at=now() WHERE id=? AND state='uploading'",avatar,id)!=1)
            throw new BadRequestException("Загрузка устарела");
    }

    @Transactional
    public void clearAvatar(long user) {
        db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",Long.class,user);
        db.update("UPDATE media_assets SET in_draft=false,touched_at=now() WHERE uploader_id=? AND kind='avatar' AND in_draft",user);
    }

    UUID avatar(long user) {
        return db.query("SELECT id FROM media_assets WHERE uploader_id=? AND kind='avatar' AND in_draft",
                (r,i)->r.getObject(1,UUID.class),user).stream().findFirst().orElse(null);
    }

    boolean readable(UUID id,Long user) {
        return Boolean.TRUE.equals(db.queryForObject("""
                SELECT EXISTS(SELECT 1 FROM media_assets m
                  LEFT JOIN leisure_cards c ON c.slug=m.card_slug
                  WHERE m.id=? AND m.state='ready' AND (
                    m.published OR
                    (m.card_slug IS NULL AND m.uploader_id=? AND (m.kind<>'avatar' OR m.in_draft)) OR
                    (m.in_draft AND (c.owner_id=? OR EXISTS
                       (SELECT 1 FROM leisure_card_coowners WHERE card_slug=c.slug AND user_id=?)))
                  ))
                """,Boolean.class,id,user,user,user));
    }

    // Called after the versioned card update, in the same transaction.
    public void sync(String slug,long user,Map<UUID,String> refs,String action) {
        db.update("UPDATE media_assets SET in_draft=false,touched_at=now() WHERE card_slug=? AND in_draft",slug);
        refs.forEach((id,kind)->{
            int count=db.update("""
                    UPDATE media_assets SET card_slug=?,in_draft=true,touched_at=now()
                    WHERE id=? AND kind=? AND state='ready'
                      AND (card_slug=? OR (card_slug IS NULL AND uploader_id=?))
                    """,slug,id,kind,slug,user);
            if (count!=1) throw new BadRequestException("Фото недоступно для этой карточки. Загрузите файл заново.");
        });
        if (!"save".equals(action))
            db.update("UPDATE media_assets SET published=(in_draft AND ?),touched_at=now() WHERE card_slug=?", "publish".equals(action),slug);
    }

    List<UUID> expired() {
        return db.query("""
                UPDATE media_assets SET state='deleting', touched_at=now()
                WHERE id IN (SELECT id FROM media_assets WHERE NOT in_draft AND NOT published
                  AND touched_at < now() - CASE WHEN state='deleting' THEN interval '1 hour' ELSE interval '24 hours' END
                  ORDER BY touched_at LIMIT 100 FOR UPDATE SKIP LOCKED)
                RETURNING id
                """,(r,i)->r.getObject(1,UUID.class));
    }

    void forget(UUID id) {
        db.update("DELETE FROM media_assets WHERE id=? AND state='deleting'",id);
    }
}
