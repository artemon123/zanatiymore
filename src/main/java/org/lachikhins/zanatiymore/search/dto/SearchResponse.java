// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.search.dto;

import org.lachikhins.zanatiymore.activity.dto.ActivityListItemResponse;
import org.lachikhins.zanatiymore.organization.dto.OrganizationResponse;

import java.util.List;

public record SearchResponse(
        List<ActivityListItemResponse> activities,
        List<OrganizationResponse> organizations
) {
}
