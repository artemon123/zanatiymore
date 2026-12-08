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
