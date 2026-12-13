// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.search;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.activity.Activity;
import org.lachikhins.zanatiymore.activity.ActivityFilter;
import org.lachikhins.zanatiymore.activity.ActivityRepository;
import org.lachikhins.zanatiymore.activity.ActivityService;
import org.lachikhins.zanatiymore.activity.ActivitySpecifications;
import org.lachikhins.zanatiymore.activity.dto.ActivityListItemResponse;
import org.lachikhins.zanatiymore.common.util.GeoUtils;
import org.lachikhins.zanatiymore.organization.Organization;
import org.lachikhins.zanatiymore.organization.OrganizationRepository;
import org.lachikhins.zanatiymore.organization.dto.OrganizationResponse;
import org.lachikhins.zanatiymore.search.dto.SearchResponse;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SearchService {

    private static final int LIMIT = 50;

    private final ActivityRepository activityRepository;
    private final OrganizationRepository organizationRepository;
    private final ActivityService activityService;

    @Transactional(readOnly = true)
    public SearchResponse search(String q, Long categoryId, Double lat, Double lng, Double radiusKm) {
        if (q == null || q.isBlank()) {
            return new SearchResponse(List.of(), List.of());
        }

        ActivityFilter filter = new ActivityFilter(null, null, q, null, null, null, null,
                false, false, false, false, null, null, null, null, null, null, null, 0, LIMIT);
        List<Activity> activities = activityRepository
                .findAll(ActivitySpecifications.build(filter), Sort.by(Sort.Direction.DESC, "createdAt"));

        List<Activity> byTaxonomy = activityService.filterByTaxonomy(
                activities,
                categoryId == null ? null : List.of(categoryId),
                null);
        List<Activity> filteredActivities = byTaxonomy.stream()
                .filter(a -> withinRadius(a.getLat(), a.getLng(), lat, lng, radiusKm))
                .limit(LIMIT)
                .toList();
        List<ActivityListItemResponse> activityItems = activityService.toListItems(filteredActivities);

        List<Organization> organizations = organizationRepository
                .findByNameContainingIgnoreCaseOrTypeContainingIgnoreCaseOrAddressContainingIgnoreCase(q, q, q);
        List<OrganizationResponse> organizationItems = organizations.stream()
                .filter(o -> withinRadius(o.getLat(), o.getLng(), lat, lng, radiusKm))
                .limit(LIMIT)
                .map(this::toResponse)
                .toList();

        return new SearchResponse(activityItems, organizationItems);
    }

    private boolean withinRadius(Double targetLat, Double targetLng, Double lat, Double lng, Double radiusKm) {
        if (lat == null || lng == null || radiusKm == null) {
            return true;
        }
        if (targetLat == null || targetLng == null) {
            return false;
        }
        return GeoUtils.haversineKm(lat, lng, targetLat, targetLng) <= radiusKm;
    }

    private OrganizationResponse toResponse(Organization o) {
        return new OrganizationResponse(
                o.getId(),
                o.getSlug(),
                o.getName(),
                o.getType(),
                o.getDescription(),
                o.getAddress(),
                o.getLat(),
                o.getLng(),
                o.getPhone(),
                o.getEmail(),
                o.getWebsite(),
                o.getLogoUrl(),
                o.getPhotos(),
                o.isVerified()
        );
    }
}
