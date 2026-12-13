// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.taxonomy.dto;

public record TaxonomyResponse(
        Long id,
        String name,
        String slug,
        String icon,
        String type,
        Long parentId,
        Integer sortOrder
) {
}
