package app.service.impl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import app.dao.ActivityDao;
import app.dto.ActivityResponseDto;
import app.entity.Activity;
import app.exception.ResourceNotFoundException;
import app.service.ActivityService;
import app.util.CommonEventUtil;

@Service
public class ActivityServiceImpl implements ActivityService {

    @Autowired
    private CommonEventUtil commonEventUtil;

    private final ActivityDao activityDao;

    public ActivityServiceImpl(ActivityDao activityDao) {
        this.activityDao = activityDao;
    }

    // Get all activities
    @Override
    public List<ActivityResponseDto> getAllActivities() {
        return activityDao.findAll()
                .stream()
                .map(this::toResponseDto)
                .collect(Collectors.toList());
    }

    // Get activity by ID
    @Override
    public ActivityResponseDto getActivityById(String id) {
	
        commonEventUtil.incrementClickCount(id);
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Activity ID is required");
        }

        Activity activity = activityDao.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Activity not found: " + id));

        return toResponseDto(activity);
    }

    // Search activities
    @Override
    public List<ActivityResponseDto> searchActivities(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAllActivities();
        }

        return activityDao.search(keyword.trim())
                .stream()
                .map(this::toResponseDto)
                .collect(Collectors.toList());
    }

    // Filter by category
    @Override
    public List<ActivityResponseDto> filterByCategory(String category) {

        if (category == null || category.isBlank()) {
            throw new IllegalArgumentException("Category is required");
        }

        return activityDao.findByCategory(category.trim())
                .stream()
                .map(this::toResponseDto)
                .collect(Collectors.toList());
    }

    // Get all activity categories
    @Override
    public List<String> getAllCategories() {
        return activityDao.findAllCategories();
    }

    // Filter by location, maximum price and date
    @Override
    public List<ActivityResponseDto> filterActivities(
            String location,
            BigDecimal maxPrice,
            LocalDate date) {

        if (maxPrice != null
                && maxPrice.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    "Maximum price cannot be negative");
        }

        String normalizedLocation =
                (location == null || location.isBlank())
                        ? null
                        : location.trim();

        return activityDao.findByFilters(
                        normalizedLocation,
                        maxPrice,
                        date)
                .stream()
                .map(this::toResponseDto)
                .collect(Collectors.toList());
    }

    // Filter activities by date range
    @Override
    public List<ActivityResponseDto> filterActivitiesByDateRange(
            LocalDate startDate,
            LocalDate endDate) {

        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException(
                    "Start date and end date are required");
        }

        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException(
                    "End date cannot be before start date");
        }

        return activityDao.findByDateRange(startDate, endDate)
                .stream()
                .map(this::toResponseDto)
                .collect(Collectors.toList());
    }

    // Filter activities within maximum distance
    public List<ActivityResponseDto> filterActivitiesByDistance(
            BigDecimal distance) {

        if (distance == null || distance.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    "Valid distance is required");
        }

        return activityDao.findByMaxDistance(distance)
                .stream()
                .map(this::toResponseDto)
                .collect(Collectors.toList());
    }

    // Filter activities by tag
    @Override
    public List<ActivityResponseDto> filterActivitiesByTag(String tag) {

        if (tag == null || tag.isBlank()) {
            throw new IllegalArgumentException("Tag is required");
        }

        return activityDao.findByTag(tag.trim())
                .stream()
                .map(this::toResponseDto)
                .collect(Collectors.toList());
    }

    private BigDecimal calculateExactRating(Activity activity) {
        if (activity == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal fallbackRating = (activity.getRating() != null && activity.getRating().compareTo(BigDecimal.ZERO) > 0)
                ? activity.getRating()
                : BigDecimal.ZERO;

        String id = activity.getId();
        if (id == null || id.isBlank() || commonEventUtil == null) {
            return fallbackRating;
        }
        try {
            List<Double> ratings = commonEventUtil.getRatingsByEventId(id);
            if (ratings == null || ratings.isEmpty()) {
                return fallbackRating;
            }
            double sum = 0.0;
            int count = 0;
            for (Double r : ratings) {
                if (r != null) {
                    sum += r;
                    count++;
                }
            }
            if (count == 0) {
                return fallbackRating;
            }
            double avg = Math.round((sum / count) * 10.0) / 10.0;
            return BigDecimal.valueOf(avg);
        } catch (Exception ex) {
            return fallbackRating;
        }
    }

    private Integer calculateExactReviewCount(Activity activity) {
        if (activity == null) {
            return 0;
        }
        Integer fallbackCount = (activity.getReviewCount() != null && activity.getReviewCount() > 0)
                ? activity.getReviewCount()
                : 0;

        String id = activity.getId();
        if (id == null || id.isBlank() || commonEventUtil == null) {
            return fallbackCount;
        }
        try {
            List<Double> ratings = commonEventUtil.getRatingsByEventId(id);
            return (ratings != null && !ratings.isEmpty()) ? ratings.size() : fallbackCount;
        } catch (Exception ex) {
            return fallbackCount;
        }
    }

    // Convert Entity to Response DTO
    private ActivityResponseDto toResponseDto(Activity activity) {

        ActivityResponseDto dto = new ActivityResponseDto();

        dto.setId(activity.getId());
        dto.setVendorId(activity.getVendorId());
        dto.setName(activity.getName());
        dto.setCategory(activity.getCategory());
        dto.setDescription(activity.getDescription());
        dto.setVenue(activity.getVenue());
        dto.setLocation(activity.getLocation());
        dto.setPrice(activity.getPrice());
        dto.setDate(activity.getDate());
        dto.setDay(activity.getDay());
        dto.setImage(activity.getImage());
        dto.setRating(calculateExactRating(activity));
        dto.setReviewCount(calculateExactReviewCount(activity));
        dto.setTags(activity.getTags());
        dto.setDistance(activity.getDistance());
        dto.setDuration(activity.getDuration());
        dto.setDays(activity.getDays());
        dto.setBadge(activity.getBadge());
        dto.setBadgeColor(activity.getBadgeColor());

        return dto;
    }
}