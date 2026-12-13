// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface ActivityRepository extends JpaRepository<Activity, Long>, JpaSpecificationExecutor<Activity> {

    List<Activity> findByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

    List<Activity> findByTitleContainingIgnoreCaseOrTypeContainingIgnoreCaseOrAddressContainingIgnoreCase(
            String title, String type, String address);
}
