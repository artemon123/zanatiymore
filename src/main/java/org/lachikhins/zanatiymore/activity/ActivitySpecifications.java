// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class ActivitySpecifications {

    private ActivitySpecifications() {
    }

    public static Specification<Activity> build(ActivityFilter f) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), Activity.Status.PUBLISHED));

            if (f.q() != null && !f.q().isBlank()) {
                String like = "%" + f.q().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), like),
                        cb.like(cb.lower(root.get("type")), like),
                        cb.like(cb.lower(root.get("address")), like)
                ));
            }
            if (f.city() != null && !f.city().isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("city")), f.city().toLowerCase()));
            }
            if ("adults".equalsIgnoreCase(f.age())) {
                predicates.add(cb.isTrue(root.get("adultOnly")));
            } else if ("kids".equalsIgnoreCase(f.age())) {
                predicates.add(cb.isFalse(root.get("adultOnly")));
            }
            if (f.priceMin() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("priceFrom"), f.priceMin()));
            }
            if (f.priceMax() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("priceFrom"), f.priceMax()));
            }
            if (f.freeOnly()) {
                predicates.add(cb.isTrue(root.get("free")));
            }
            if (f.hasTrial()) {
                predicates.add(cb.isTrue(root.get("hasTrial")));
            }
            if (f.allowsSingle()) {
                predicates.add(cb.isTrue(root.get("allowsSingle")));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
