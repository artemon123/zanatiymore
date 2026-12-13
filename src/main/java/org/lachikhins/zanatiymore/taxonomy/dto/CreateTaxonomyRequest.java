// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.taxonomy.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateTaxonomyRequest(
        @NotBlank @Size(max = 255) String name,
        @Size(max = 255) String slug,
        @Size(max = 16) String icon,
        @NotBlank String type,
        Long parentId,
        Integer sortOrder
) {
}
