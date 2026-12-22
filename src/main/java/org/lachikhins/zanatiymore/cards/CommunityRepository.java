// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import lombok.RequiredArgsConstructor;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.lachikhins.zanatiymore.common.exception.NotFoundException;

@Repository
@RequiredArgsConstructor
class CommunityRepository {
    private final JdbcTemplate db;
    long registerVisit(){
        return db.queryForObject("UPDATE visitor_counter SET total=total+1 RETURNING total",Long.class);
    }

    void count(String kind,String label){
        db.update("""
            INSERT INTO site_stats(day,kind,label) VALUES ((now() AT TIME ZONE 'Europe/Moscow')::date,?,?)
            ON CONFLICT(day,kind,label) DO UPDATE SET hits=site_stats.hits+1
            """,kind,label);
    }

    Map<String,Object> dashboard(){
        var data=new LinkedHashMap<>(db.queryForMap("""
            SELECT count(*) AS users,count(*) FILTER(WHERE role='ORGANIZER') AS organizers,
              (SELECT count(*) FROM leisure_cards WHERE published IS NOT NULL) AS published,
              (SELECT count(*) FROM leisure_profiles) AS profiles,
              (SELECT coalesce(sum(hits),0) FROM site_stats WHERE kind='page') AS views,
              (SELECT coalesce(sum(hits),0) FROM site_stats WHERE kind='visit') AS visits FROM users
            """));
        data.put("events",db.queryForList("""
            SELECT kind,label,hits FROM (
              SELECT kind,label,sum(hits) AS hits,row_number() OVER(PARTITION BY kind ORDER BY sum(hits) DESC) AS rank
              FROM site_stats WHERE kind<>'visit' GROUP BY kind,label
            ) ranked WHERE rank<=20 ORDER BY kind,hits DESC
            """));
        return data;
    }
    List<Map<String,Object>> comments(Long profile,long before){
        return db.queryForList("""
            SELECT c.id,p.name,c.body,c.created FROM profile_comments c JOIN leisure_profiles p ON p.id=c.profile_id
            WHERE c.id<? AND c.profile_id=coalesce(?,c.profile_id) ORDER BY c.id DESC LIMIT 50
            """,before,profile);
    }
    Map<String,Object> profile(long id){
        var rows=db.queryForList("""
            SELECT slug,published->>'title' AS title,published->>'organizer' AS organizer
            FROM leisure_cards WHERE published_profile_id=? AND published IS NOT NULL ORDER BY slug
            """,id);
        if(rows.isEmpty())throw new NotFoundException("Организация не опубликована");
        return Map.of("id",id,"name",rows.get(0).get("organizer"),"cards",rows,"comments",comments(id,Long.MAX_VALUE));
    }
    Long publicId(String slug){
        return db.query("SELECT published_profile_id FROM leisure_cards WHERE slug=? AND published_profile_id IS NOT NULL AND published IS NOT NULL",
                (r,i)->r.getLong(1),slug).stream().findFirst().orElse(null);
    }
    boolean post(long id,long user,String body){
        return db.update("""
            INSERT INTO profile_comments(profile_id,author_id,body) SELECT ?,?,? WHERE EXISTS (
              SELECT 1 FROM leisure_cards WHERE published_profile_id=? AND published IS NOT NULL)
            """,id,user,body,id)==1;
    }
    void delete(long id){db.update("DELETE FROM profile_comments WHERE id=?",id);}
}
