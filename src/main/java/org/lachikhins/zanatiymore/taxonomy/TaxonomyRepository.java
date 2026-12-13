// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.taxonomy;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TaxonomyRepository extends JpaRepository<Taxonomy, Long> {

    boolean existsBySlug(String slug);
}
