// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.lachikhins.zanatiymore.organization.Organization;
import org.lachikhins.zanatiymore.taxonomy.Taxonomy;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "activities")
@Getter
@Setter
@NoArgsConstructor
public class Activity {

    public enum Status { DRAFT, PUBLISHED, ARCHIVED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "organization_id")
    private Organization organization;

    @ManyToMany
    @JoinTable(
            name = "activity_taxonomies",
            joinColumns = @JoinColumn(name = "activity_id"),
            inverseJoinColumns = @JoinColumn(name = "taxonomy_id"))
    private Set<Taxonomy> taxonomies = new HashSet<>();

    @Column(nullable = false)
    private String title;

    private String type;

    @Column(columnDefinition = "text")
    private String description;

    private String address;

    private String city;

    private Double lat;

    private Double lng;

    @Column(name = "min_age")
    private Integer minAge;

    @Column(name = "adult_only")
    private boolean adultOnly;

    @Column(name = "price_from")
    private BigDecimal priceFrom;

    @Column(name = "price_unit")
    private String priceUnit;

    @Column(name = "is_free")
    private boolean free;

    @Column(name = "has_trial")
    private boolean hasTrial;

    @Column(name = "allows_single")
    private boolean allowsSingle = true;

    @Column(name = "can_come_alone")
    private boolean canComeAlone;

    private String color;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private Status status = Status.PUBLISHED;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
