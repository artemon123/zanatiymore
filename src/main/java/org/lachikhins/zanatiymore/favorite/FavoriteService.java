// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.favorite;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.activity.ActivityService;
import org.lachikhins.zanatiymore.activity.dto.ActivityListItemResponse;
import org.lachikhins.zanatiymore.activity.ActivityRepository;
import org.lachikhins.zanatiymore.common.exception.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final ActivityRepository activityRepository;
    private final ActivityService activityService;

    @Transactional(readOnly = true)
    public List<ActivityListItemResponse> list(Long userId) {
        return activityService.listByIds(favoriteRepository.findActivityIdsByUserId(userId));
    }

    @Transactional
    public void add(Long userId, Long activityId) {
        if (!activityRepository.existsById(activityId)) {
            throw new NotFoundException("Activity not found");
        }
        Favorite favorite = new Favorite();
        favorite.setId(new FavoriteId(userId, activityId));
        favoriteRepository.save(favorite);
    }

    @Transactional
    public void remove(Long userId, Long activityId) {
        favoriteRepository.deleteById(new FavoriteId(userId, activityId));
    }
}
