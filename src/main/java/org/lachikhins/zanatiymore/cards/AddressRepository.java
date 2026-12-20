// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.cards;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.util.*;
import static org.lachikhins.zanatiymore.cards.Catalog.*;

@Repository
@RequiredArgsConstructor
class AddressRepository {
    private final JdbcTemplate db;
    List<Venue> list(long user){
        return db.query("SELECT id,city,address,lat,lon,district FROM personal_places WHERE owner_id=? ORDER BY city,address",
                (r,i)->new Venue(r.getString(1),r.getString(2),r.getString(3),r.getDouble(4),r.getDouble(5),true,r.getString(6)),user);
    }
    void save(long user,Venue place){
        db.update("""
            INSERT INTO personal_places(id,owner_id,city,address,district,lat,lon) VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(owner_id,city,address) DO UPDATE SET district=excluded.district,lat=excluded.lat,lon=excluded.lon
            """,UUID.randomUUID(),user,place.city().strip(),place.address().strip(),place.district(),place.lat(),place.lon());
    }
    void remove(long user,UUID id){
        db.update("DELETE FROM personal_places WHERE owner_id=? AND id=?",user,id);
    }
}
