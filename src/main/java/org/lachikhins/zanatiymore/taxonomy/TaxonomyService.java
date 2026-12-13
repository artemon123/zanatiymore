// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.taxonomy;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.common.exception.BadRequestException;
import org.lachikhins.zanatiymore.common.exception.ConflictException;
import org.lachikhins.zanatiymore.common.exception.NotFoundException;
import org.lachikhins.zanatiymore.common.util.SlugUtils;
import org.lachikhins.zanatiymore.taxonomy.dto.CreateTaxonomyRequest;
import org.lachikhins.zanatiymore.taxonomy.dto.TaxonomyResponse;
import org.lachikhins.zanatiymore.taxonomy.dto.UpdateTaxonomyRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class TaxonomyService {

    private final TaxonomyRepository taxonomyRepository;

    @Transactional(readOnly = true)
    public List<TaxonomyResponse> list(TaxonomyType type, Long parentId) {
        List<Taxonomy> all = taxonomyRepository.findAll(Sort.by(
                Sort.Order.asc("sortOrder"),
                Sort.Order.asc("name")));
        return all.stream()
                .filter(t -> type == null || t.getType() == type)
                .filter(t -> parentId == null || parentId.equals(t.getParentId()))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TaxonomyResponse> listCategories() {
        return list(TaxonomyType.CATEGORY, null);
    }

    @Transactional
    public TaxonomyResponse create(CreateTaxonomyRequest request) {
        TaxonomyType type = parseType(request.type());

        if (request.parentId() != null && !taxonomyRepository.existsById(request.parentId())) {
            throw new NotFoundException("Parent taxonomy not found");
        }

        Taxonomy taxonomy = new Taxonomy();
        taxonomy.setName(request.name());
        taxonomy.setSlug(uniqueSlug(request.slug(), request.name()));
        taxonomy.setIcon(request.icon());
        taxonomy.setType(type);
        taxonomy.setParentId(request.parentId());
        taxonomy.setSortOrder(request.sortOrder() == null ? 0 : request.sortOrder());

        return toResponse(taxonomyRepository.save(taxonomy));
    }

    @Transactional
    public TaxonomyResponse update(Long id, UpdateTaxonomyRequest request) {
        Taxonomy taxonomy = taxonomyRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Taxonomy not found"));

        if (request.parentId() != null) {
            if (request.parentId().equals(id)) {
                throw new ConflictException("Taxonomy cannot be its own parent");
            }
            if (!taxonomyRepository.existsById(request.parentId())) {
                throw new NotFoundException("Parent taxonomy not found");
            }
            taxonomy.setParentId(request.parentId());
        }
        if (request.name() != null) taxonomy.setName(request.name());
        if (request.slug() != null) taxonomy.setSlug(SlugUtils.slugify(request.slug()));
        if (request.icon() != null) taxonomy.setIcon(request.icon());
        if (request.type() != null) taxonomy.setType(parseType(request.type()));
        if (request.sortOrder() != null) taxonomy.setSortOrder(request.sortOrder());

        return toResponse(taxonomyRepository.save(taxonomy));
    }

    @Transactional
    public void delete(Long id) {
        Taxonomy taxonomy = taxonomyRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Taxonomy not found"));
        if (taxonomyRepository.findAll().stream().anyMatch(t -> id.equals(t.getParentId()))) {
            throw new ConflictException("Cannot delete taxonomy with children");
        }
        taxonomyRepository.delete(taxonomy);
    }

    private TaxonomyType parseType(String type) {
        try {
            return TaxonomyType.valueOf(type.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid taxonomy type");
        }
    }

    private String uniqueSlug(String slug, String name) {
        String base = slug != null && !slug.isBlank() ? SlugUtils.slugify(slug) : SlugUtils.slugify(name);
        if (base.isBlank()) {
            base = "taxonomy";
        }
        String candidate = base;
        int counter = 1;
        while (taxonomyRepository.existsBySlug(candidate)) {
            candidate = base + "-" + counter++;
        }
        return candidate;
    }

    private TaxonomyResponse toResponse(Taxonomy t) {
        return new TaxonomyResponse(
                t.getId(),
                t.getName(),
                t.getSlug(),
                t.getIcon(),
                t.getType().name(),
                t.getParentId(),
                t.getSortOrder()
        );
    }
}
