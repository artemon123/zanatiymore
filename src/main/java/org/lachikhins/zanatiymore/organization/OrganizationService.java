// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.organization;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.common.api.PageResponse;
import org.lachikhins.zanatiymore.common.exception.ForbiddenException;
import org.lachikhins.zanatiymore.common.exception.NotFoundException;
import org.lachikhins.zanatiymore.common.util.SlugUtils;
import org.lachikhins.zanatiymore.organization.dto.CreateOrganizationRequest;
import org.lachikhins.zanatiymore.organization.dto.OrganizationResponse;
import org.lachikhins.zanatiymore.organization.dto.UpdateOrganizationRequest;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.lachikhins.zanatiymore.user.User;
import org.lachikhins.zanatiymore.user.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class OrganizationService {

    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public PageResponse<OrganizationResponse> list(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        var result = organizationRepository.findAll(pageable);
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public OrganizationResponse getBySlug(String slug) {
        return toResponse(findBySlug(slug));
    }

    @Transactional(readOnly = true)
    public java.util.List<OrganizationResponse> listMine(Long userId) {
        return organizationRepository.findByOwnerId(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public OrganizationResponse create(Long userId, CreateOrganizationRequest request) {
        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));

        String base = request.slug() != null && !request.slug().isBlank()
                ? SlugUtils.slugify(request.slug())
                : SlugUtils.slugify(request.name());
        if (base.isBlank()) {
            base = "org";
        }

        Organization organization = new Organization();
        organization.setOwner(owner);
        organization.setSlug(uniqueSlug(base));
        organization.setName(request.name());
        organization.setType(request.type());
        organization.setDescription(request.description());
        organization.setAddress(request.address());
        organization.setLat(request.lat());
        organization.setLng(request.lng());
        organization.setPhone(request.phone());
        organization.setEmail(request.email());
        organization.setWebsite(request.website());
        organization.setLogoUrl(request.logoUrl());
        organization.setPhotos(request.photos());

        return toResponse(organizationRepository.save(organization));
    }

    @Transactional
    public OrganizationResponse update(Long userId, String slug, UpdateOrganizationRequest request) {
        Organization organization = findBySlug(slug);
        assertOwner(organization, userId);

        if (request.name() != null) organization.setName(request.name());
        if (request.type() != null) organization.setType(request.type());
        if (request.description() != null) organization.setDescription(request.description());
        if (request.address() != null) organization.setAddress(request.address());
        if (request.lat() != null) organization.setLat(request.lat());
        if (request.lng() != null) organization.setLng(request.lng());
        if (request.phone() != null) organization.setPhone(request.phone());
        if (request.email() != null) organization.setEmail(request.email());
        if (request.website() != null) organization.setWebsite(request.website());
        if (request.logoUrl() != null) organization.setLogoUrl(request.logoUrl());
        if (request.photos() != null) organization.setPhotos(request.photos());

        return toResponse(organizationRepository.save(organization));
    }

    private Organization findBySlug(String slug) {
        return organizationRepository.findBySlug(slug)
                .orElseThrow(() -> new NotFoundException("Organization not found"));
    }

    private String uniqueSlug(String base) {
        String slug = base;
        int counter = 1;
        while (organizationRepository.existsBySlug(slug)) {
            slug = base + "-" + counter++;
        }
        return slug;
    }

    private void assertOwner(Organization organization, Long userId) {
        boolean admin = "ADMIN".equalsIgnoreCase(SecurityUtils.currentRole());
        if (!admin && !organization.getOwner().getId().equals(userId)) {
            throw new ForbiddenException("Not the owner of this organization");
        }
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
