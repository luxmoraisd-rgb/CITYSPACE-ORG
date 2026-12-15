package app.dao;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import app.entity.Activity;

public interface ActivityDao {

    // Get all activities
    List<Activity> findAll();

    // Get activity by ID
    Optional<Activity> findById(String id);

    // Search activities
    List<Activity> search(String keyword);

    // Filter activities by category
    List<Activity> findByCategory(String category);

    // Get available categories
    List<String> findAllCategories();

    // Filter by location, price and date
    List<Activity> findByFilters(
            String location,
            BigDecimal maxPrice,
            LocalDate date);
    List<Activity> findByDateRange(LocalDate startDate, LocalDate endDate);

    List<Activity> findByMaxDistance(BigDecimal distance);

    List<Activity> findByTag(String tag);
}