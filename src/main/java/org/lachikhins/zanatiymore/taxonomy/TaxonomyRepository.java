package org.lachikhins.zanatiymore.taxonomy;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TaxonomyRepository extends JpaRepository<Taxonomy, Long> {

    boolean existsBySlug(String slug);
}
