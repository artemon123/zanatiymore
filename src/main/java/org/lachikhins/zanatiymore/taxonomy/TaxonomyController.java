// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.taxonomy;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.taxonomy.dto.CreateTaxonomyRequest;
import org.lachikhins.zanatiymore.taxonomy.dto.TaxonomyResponse;
import org.lachikhins.zanatiymore.taxonomy.dto.UpdateTaxonomyRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class TaxonomyController {

    private final TaxonomyService taxonomyService;

    @GetMapping("/api/v1/taxonomies")
    public List<TaxonomyResponse> list(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Long parentId) {
        TaxonomyType taxonomyType = type == null ? null : parseType(type);
        return taxonomyService.list(taxonomyType, parentId);
    }

    @GetMapping("/api/v1/categories")
    public List<TaxonomyResponse> categories() {
        return taxonomyService.listCategories();
    }

    @PostMapping("/api/v1/taxonomies")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public TaxonomyResponse create(@Valid @RequestBody CreateTaxonomyRequest request) {
        return taxonomyService.create(request);
    }

    @PatchMapping("/api/v1/taxonomies/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TaxonomyResponse update(@PathVariable Long id, @Valid @RequestBody UpdateTaxonomyRequest request) {
        return taxonomyService.update(id, request);
    }

    @DeleteMapping("/api/v1/taxonomies/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        taxonomyService.delete(id);
    }

    private TaxonomyType parseType(String type) {
        try {
            return TaxonomyType.valueOf(type.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new org.lachikhins.zanatiymore.common.exception.BadRequestException("Invalid taxonomy type");
        }
    }
}
