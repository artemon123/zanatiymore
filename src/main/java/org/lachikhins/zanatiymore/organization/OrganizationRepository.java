// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.organization;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrganizationRepository extends JpaRepository<Organization, Long> {

    Optional<Organization> findBySlug(String slug);

    boolean existsBySlug(String slug);

    Page<Organization> findAll(Pageable pageable);

    List<Organization> findByOwnerId(Long ownerId);

    List<Organization> findByNameContainingIgnoreCaseOrTypeContainingIgnoreCaseOrAddressContainingIgnoreCase(
            String name, String type, String address);
}
