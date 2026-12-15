package app.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import app.dto.ActivityResponseDto;

public interface ActivityService {

    // Get all activities
    List<ActivityResponseDto> getAllActivities();

    // Get activity by ID
    ActivityResponseDto getActivityById(String id);

    // Search activities
    List<ActivityResponseDto> searchActivities(String keyword);

    // Filter by category
    List<ActivityResponseDto> filterByCategory(String category);

    // Get all categories
    List<String> getAllCategories();

    // Filter by location, maximum price and date
    List<ActivityResponseDto> filterActivities(
            String location,
            BigDecimal maxPrice,
            LocalDate date);

    // Filter activities by date range
    List<ActivityResponseDto> filterActivitiesByDateRange(
            LocalDate startDate,
            LocalDate endDate);

    // Filter activities within maximum distance
    List<ActivityResponseDto> filterActivitiesByDistance(
            BigDecimal distance);

    // Filter activities by tag
    List<ActivityResponseDto> filterActivitiesByTag(
            String tag);
}