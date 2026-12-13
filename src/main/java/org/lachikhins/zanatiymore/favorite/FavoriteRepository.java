// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.favorite;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FavoriteRepository extends JpaRepository<Favorite, FavoriteId> {

    @Query("""
            select f.id.activityId from Favorite f
            where f.id.userId = :userId
            order by f.createdAt desc
            """)
    List<Long> findActivityIdsByUserId(@Param("userId") Long userId);
}
