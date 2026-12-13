// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.activity.dto.*;
import org.lachikhins.zanatiymore.common.api.PageResponse;
import org.lachikhins.zanatiymore.common.exception.BadRequestException;
import org.lachikhins.zanatiymore.common.exception.ForbiddenException;
import org.lachikhins.zanatiymore.common.exception.NotFoundException;
import org.lachikhins.zanatiymore.common.util.GeoUtils;
import org.lachikhins.zanatiymore.organization.Organization;
import org.lachikhins.zanatiymore.organization.OrganizationRepository;
import org.lachikhins.zanatiymore.schedule.Schedule;
import org.lachikhins.zanatiymore.schedule.ScheduleRepository;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.lachikhins.zanatiymore.taxonomy.Taxonomy;
import org.lachikhins.zanatiymore.taxonomy.TaxonomyRepository;
import org.lachikhins.zanatiymore.taxonomy.TaxonomyType;
import org.lachikhins.zanatiymore.taxonomy.dto.TaxonomyResponse;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.function.Predicate;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ActivityService {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    private final ActivityRepository activityRepository;
    private final ScheduleRepository scheduleRepository;
    private final OrganizationRepository organizationRepository;
    private final TaxonomyRepository taxonomyRepository;

    @Transactional(readOnly = true)
    public PageResponse<ActivityListItemResponse> list(ActivityFilter f) {
        Predicate<Schedule> slotFilter = scheduleFilter(f.when(), f.timeFrom(), f.timeTo());
        Specification<Activity> spec = ActivitySpecifications.build(f);
        List<Activity> activities = activityRepository
                .findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt"));

        if (activities.isEmpty()) {
            return PageResponse.of(List.of(), f.page(), f.size(), 0);
        }

        List<Activity> taxonomyFiltered = filterByTaxonomy(activities, f.categoryIds(), f.tagId());
        Map<Long, List<Schedule>> schedules = loadSchedules(taxonomyFiltered);

        if (slotFilter != null) {
            schedules.replaceAll((id, slots) -> slots.stream().filter(slotFilter).toList());
        }

        List<ActivityListItemResponse> items = taxonomyFiltered.stream()
                .filter(a -> !f.hasSeats() || hasSeats(schedules.getOrDefault(a.getId(), List.of())))
                .filter(a -> slotFilter == null || !schedules.getOrDefault(a.getId(), List.of()).isEmpty())
                .map(a -> toListItem(a, schedules.getOrDefault(a.getId(), List.of()), distance(a, f)))
                .filter(item -> f.radiusKm() == null || item.distanceKm() == null || item.distanceKm() <= f.radiusKm())
                .toList();

        List<ActivityListItemResponse> sorted = sort(items, f.sort());

        int total = sorted.size();
        int from = f.page() * f.size();
        int to = Math.min(from + f.size(), total);
        List<ActivityListItemResponse> page = from >= total ? List.of() : sorted.subList(from, to);
        return PageResponse.of(page, f.page(), f.size(), total);
    }

    public List<Activity> filterByTaxonomy(List<Activity> activities, List<Long> categoryIds, Long tagId) {
        boolean noCategories = categoryIds == null || categoryIds.isEmpty();
        if (noCategories && tagId == null) {
            return activities;
        }
        Set<Long> categories = noCategories ? null : collectDescendantIds(categoryIds);
        return activities.stream()
                .filter(a -> matchesTaxonomy(a, categories, tagId))
                .toList();
    }

    @Transactional(readOnly = true)
    public ActivityDetailResponse get(Long id) {
        Activity activity = activityRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Activity not found"));
        List<Schedule> schedules = scheduleRepository.findByActivityIdAndActiveTrueOrderByStartTimeAsc(id);
        return toDetail(activity, schedules);
    }

    @Transactional
    public ActivityDetailResponse create(Long userId, CreateActivityRequest req) {
        Organization organization = organizationRepository.findById(req.organizationId())
                .orElseThrow(() -> new NotFoundException("Organization not found"));
        assertOrganizationOwner(organization, userId);

        Activity activity = new Activity();
        activity.setOrganization(organization);
        activity.setTaxonomies(loadTaxonomies(req.taxonomyIds()));
        activity.setTitle(req.title());
        activity.setType(req.type());
        activity.setDescription(req.description());
        activity.setAddress(req.address());
        activity.setCity(req.city());
        activity.setLat(req.lat());
        activity.setLng(req.lng());
        activity.setMinAge(req.minAge());
        activity.setAdultOnly(req.adultOnly());
        activity.setPriceFrom(req.priceFrom());
        activity.setPriceUnit(req.priceUnit());
        activity.setFree(req.free());
        activity.setHasTrial(req.hasTrial());
        activity.setAllowsSingle(req.allowsSingle());
        activity.setCanComeAlone(req.canComeAlone());
        activity.setColor(req.color());
        activity.setStatus(parseStatus(req.status()));

        Activity saved = activityRepository.save(activity);
        return toDetail(saved, List.of());
    }

    @Transactional
    public ActivityDetailResponse update(Long userId, Long id, UpdateActivityRequest req) {
        Activity activity = activityRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Activity not found"));
        assertOrganizationOwner(activity.getOrganization(), userId);

        if (req.taxonomyIds() != null) {
            activity.setTaxonomies(loadTaxonomies(req.taxonomyIds()));
        }
        if (req.title() != null) activity.setTitle(req.title());
        if (req.type() != null) activity.setType(req.type());
        if (req.description() != null) activity.setDescription(req.description());
        if (req.address() != null) activity.setAddress(req.address());
        if (req.city() != null) activity.setCity(req.city());
        if (req.lat() != null) activity.setLat(req.lat());
        if (req.lng() != null) activity.setLng(req.lng());
        if (req.minAge() != null) activity.setMinAge(req.minAge());
        if (req.adultOnly() != null) activity.setAdultOnly(req.adultOnly());
        if (req.priceFrom() != null) activity.setPriceFrom(req.priceFrom());
        if (req.priceUnit() != null) activity.setPriceUnit(req.priceUnit());
        if (req.free() != null) activity.setFree(req.free());
        if (req.hasTrial() != null) activity.setHasTrial(req.hasTrial());
        if (req.allowsSingle() != null) activity.setAllowsSingle(req.allowsSingle());
        if (req.canComeAlone() != null) activity.setCanComeAlone(req.canComeAlone());
        if (req.color() != null) activity.setColor(req.color());
        if (req.status() != null) activity.setStatus(parseStatus(req.status()));

        List<Schedule> schedules = scheduleRepository.findByActivityIdAndActiveTrueOrderByStartTimeAsc(id);
        return toDetail(activityRepository.save(activity), schedules);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        Activity activity = activityRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Activity not found"));
        assertOrganizationOwner(activity.getOrganization(), userId);
        activityRepository.delete(activity);
    }

    @Transactional(readOnly = true)
    public List<ActivityListItemResponse> listByOrganizationSlug(String slug) {
        Organization organization = organizationRepository.findBySlug(slug)
                .orElseThrow(() -> new NotFoundException("Organization not found"));
        return toListItems(activityRepository.findByOrganizationIdOrderByCreatedAtDesc(organization.getId()));
    }

    @Transactional(readOnly = true)
    public List<ActivityListItemResponse> listByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return toListItems(activityRepository.findAllById(ids));
    }

    public List<ActivityListItemResponse> toListItems(List<Activity> activities) {
        if (activities == null || activities.isEmpty()) {
            return List.of();
        }
        Map<Long, List<Schedule>> schedules = loadSchedules(activities);
        return activities.stream()
                .map(a -> toListItem(a, schedules.getOrDefault(a.getId(), List.of()), null))
                .toList();
    }

    private Set<Taxonomy> loadTaxonomies(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return new HashSet<>();
        }
        List<Taxonomy> found = taxonomyRepository.findAllById(ids);
        long distinct = ids.stream().distinct().count();
        if (found.size() != distinct) {
            throw new NotFoundException("One or more taxonomies not found");
        }
        return new HashSet<>(found);
    }

    private Set<Long> collectDescendantIds(List<Long> rootIds) {
        List<Taxonomy> all = taxonomyRepository.findAll();
        Map<Long, List<Long>> childrenByParent = all.stream()
                .filter(t -> t.getParentId() != null)
                .collect(Collectors.groupingBy(
                        Taxonomy::getParentId,
                        Collectors.mapping(Taxonomy::getId, Collectors.toList())));
        Set<Long> result = new HashSet<>();
        Deque<Long> stack = new ArrayDeque<>(rootIds);
        while (!stack.isEmpty()) {
            Long id = stack.pop();
            if (result.add(id)) {
                childrenByParent.getOrDefault(id, List.of()).forEach(stack::push);
            }
        }
        return result;
    }

    private boolean matchesTaxonomy(Activity a, Set<Long> categories, Long tagId) {
        Set<Long> ids = a.getTaxonomies().stream()
                .map(Taxonomy::getId)
                .collect(Collectors.toSet());
        if (categories != null && !categories.isEmpty() && ids.stream().noneMatch(categories::contains)) {
            return false;
        }
        if (tagId != null && !ids.contains(tagId)) {
            return false;
        }
        return true;
    }

    private Map<Long, List<Schedule>> loadSchedules(List<Activity> activities) {
        List<Long> ids = activities.stream().map(Activity::getId).toList();
        return scheduleRepository.findByActivityIdInAndActiveTrue(ids).stream()
                .collect(Collectors.groupingBy(s -> s.getActivity().getId()));
    }

    private ActivityListItemResponse toListItem(Activity a, List<Schedule> schedules, Double distanceKm) {
        return new ActivityListItemResponse(
                a.getId(),
                a.getOrganization().getId(),
                a.getOrganization().getSlug(),
                a.getOrganization().getName(),
                a.getTitle(),
                a.getType(),
                a.getAddress(),
                a.getCity(),
                a.getLat(),
                a.getLng(),
                taxonomiesOf(a),
                primaryCategory(a),
                new AgeDto(a.getMinAge(), a.isAdultOnly()),
                new PriceDto(a.getPriceFrom(), "RUB", a.getPriceUnit(), a.isFree()),
                distanceKm,
                times(schedules),
                scheduleSlots(schedules),
                seatsAvailable(schedules),
                a.getColor()
        );
    }

    private ActivityDetailResponse toDetail(Activity a, List<Schedule> schedules) {
        return new ActivityDetailResponse(
                a.getId(),
                a.getOrganization().getId(),
                a.getOrganization().getSlug(),
                a.getOrganization().getName(),
                a.getTitle(),
                a.getType(),
                a.getDescription(),
                a.getAddress(),
                a.getCity(),
                a.getLat(),
                a.getLng(),
                taxonomiesOf(a),
                primaryCategory(a),
                new AgeDto(a.getMinAge(), a.isAdultOnly()),
                new PriceDto(a.getPriceFrom(), "RUB", a.getPriceUnit(), a.isFree()),
                a.isHasTrial(),
                a.isAllowsSingle(),
                a.isCanComeAlone(),
                a.getColor(),
                a.getStatus().name(),
                times(schedules),
                seatsAvailable(schedules)
        );
    }

    private List<TaxonomyResponse> taxonomiesOf(Activity a) {
        return a.getTaxonomies().stream()
                .sorted(Comparator
                        .comparing((Taxonomy t) -> t.getType() == TaxonomyType.CATEGORY ? 0 : 1)
                        .thenComparing(t -> t.getSortOrder() == null ? Integer.MAX_VALUE : t.getSortOrder())
                        .thenComparing(t -> t.getName() == null ? "" : t.getName()))
                .map(this::toTaxonomyResponse)
                .toList();
    }

    private TaxonomyResponse toTaxonomyResponse(Taxonomy t) {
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

    private String primaryCategory(Activity a) {
        return a.getTaxonomies().stream()
                .filter(t -> t.getType() == TaxonomyType.CATEGORY)
                .min(Comparator.comparing(t -> t.getSortOrder() == null ? Integer.MAX_VALUE : t.getSortOrder()))
                .map(Taxonomy::getName)
                .orElse(null);
    }

    private List<String> times(List<Schedule> schedules) {
        return schedules.stream()
                .map(s -> s.getStartTime().format(TIME))
                .distinct()
                .sorted()
                .toList();
    }

    private List<ScheduleSlotResponse> scheduleSlots(List<Schedule> schedules) {
        return schedules.stream()
                .sorted(Comparator
                        .comparing((Schedule s) -> s.getWeekday() == null ? Integer.MAX_VALUE : s.getWeekday())
                        .thenComparing(Schedule::getStartTime))
                .map(s -> new ScheduleSlotResponse(
                        s.getId(),
                        s.getType().name(),
                        s.getWeekday(),
                        s.getDate() == null ? null : s.getDate().toString(),
                        s.getStartTime().format(TIME),
                        s.getEndTime().format(TIME),
                        s.getSeatsTotal(),
                        s.getSeatsAvailable()
                ))
                .toList();
    }

    private int seatsAvailable(List<Schedule> schedules) {
        return schedules.stream()
                .mapToInt(Schedule::getSeatsAvailable)
                .min()
                .orElse(0);
    }

    private boolean hasSeats(List<Schedule> schedules) {
        return schedules.stream().anyMatch(s -> s.getSeatsAvailable() > 0);
    }

    private Double distance(Activity a, ActivityFilter f) {
        if (f.lat() == null || f.lng() == null || a.getLat() == null || a.getLng() == null) {
            return null;
        }
        return GeoUtils.haversineKm(f.lat(), f.lng(), a.getLat(), a.getLng());
    }

    private List<ActivityListItemResponse> sort(List<ActivityListItemResponse> items, String sort) {
        if (sort == null || sort.isBlank()) {
            return items;
        }
        Comparator<ActivityListItemResponse> comparator = switch (sort.toLowerCase()) {
            case "distance" -> Comparator.comparing(
                    ActivityListItemResponse::distanceKm,
                    Comparator.nullsLast(Comparator.naturalOrder()));
            case "price" -> Comparator.comparing(i ->
                    i.price().free() ? BigDecimal.ZERO
                            : (i.price().from() == null ? BigDecimal.valueOf(Long.MAX_VALUE) : i.price().from()));
            default -> null;
        };
        if (comparator == null) {
            return items;
        }
        return items.stream().sorted(comparator).toList();
    }

    // Фильтруем сами слоты, чтобы время и наличие мест относились к одному посещению.
    static Predicate<Schedule> scheduleFilter(String when, String timeFrom, String timeTo) {
        boolean hasDay = when != null && !when.isBlank() && !"any".equalsIgnoreCase(when);
        boolean hasFrom = timeFrom != null && !timeFrom.isBlank();
        boolean hasTo = timeTo != null && !timeTo.isBlank();
        if (!hasDay && !hasFrom && !hasTo) return null;
        if (hasFrom != hasTo) throw new BadRequestException("Both timeFrom and timeTo are required");

        try {
            LocalDate today = LocalDate.now(ZoneId.of("Europe/Moscow"));
            Predicate<Schedule> day = switch (hasDay ? when.toLowerCase(Locale.ROOT) : "any") {
                case "any" -> slot -> true;
                case "today" -> slot -> matchesDay(slot, today);
                case "tonight" -> slot -> matchesDay(slot, today) && slot.getStartTime().getHour() >= 18;
                case "tomorrow" -> slot -> matchesDay(slot, today.plusDays(1));
                case "weekend" -> ActivityService::matchesWeekend;
                default -> {
                    LocalDate date = LocalDate.parse(when);
                    yield slot -> matchesDay(slot, date);
                }
            };
            if (!hasFrom) return day;
            LocalTime from = LocalTime.parse(timeFrom);
            LocalTime to = LocalTime.parse(timeTo);
            if (!from.isBefore(to)) throw new BadRequestException("timeFrom must precede timeTo");
            return day.and(slot -> slot.getStartTime().isBefore(to) && slot.getEndTime().isAfter(from));
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Expected a schedule preset or YYYY-MM-DD and times in HH:mm");
        }
    }

    private static boolean matchesDay(Schedule s, LocalDate day) {
        if (s.getType() == Schedule.Type.ONE_TIME) {
            return day.equals(s.getDate());
        }
        return s.getWeekday() != null && s.getWeekday() == dayIndex(day);
    }

    private static boolean matchesWeekend(Schedule s) {
        if (s.getType() == Schedule.Type.ONE_TIME) {
            return s.getDate() != null
                    && (s.getDate().getDayOfWeek() == DayOfWeek.SATURDAY
                    || s.getDate().getDayOfWeek() == DayOfWeek.SUNDAY);
        }
        return s.getWeekday() != null && (s.getWeekday() == 5 || s.getWeekday() == 6);
    }

    private static int dayIndex(LocalDate day) {
        return day.getDayOfWeek().getValue() - 1;
    }

    private Activity.Status parseStatus(String status) {
        if (status == null || status.isBlank()) {
            return Activity.Status.PUBLISHED;
        }
        try {
            return Activity.Status.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid activity status");
        }
    }

    private void assertOrganizationOwner(Organization organization, Long userId) {
        boolean admin = "ADMIN".equalsIgnoreCase(SecurityUtils.currentRole());
        if (!admin && !organization.getOwner().getId().equals(userId)) {
            throw new ForbiddenException("Not the owner of this organization");
        }
    }
}
