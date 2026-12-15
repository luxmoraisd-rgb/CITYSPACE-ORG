package app.Controller;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.dto.ActivityResponseDto;
import app.Service.ActivityService;

@RestController
@RequestMapping("/api/activities")
@CrossOrigin(origins = "http://localhost:5173")
public class ActivityController {

    private final ActivityService activityService;

    public ActivityController(ActivityService activityService) {
        this.activityService = activityService;
    }

    // Get all activities
    @GetMapping
    public ResponseEntity<List<ActivityResponseDto>> getAllActivities() {
        return ResponseEntity.ok(activityService.getAllActivities());
    }

    // Get activity by ID
    @GetMapping("/{id}")
    public ResponseEntity<ActivityResponseDto> getActivityById(
            @PathVariable String id) {
        return ResponseEntity.ok(activityService.getActivityById(id));
    }

    // Search activities
    @GetMapping("/search")
    public ResponseEntity<List<ActivityResponseDto>> searchActivities(
            @RequestParam String keyword) {
        return ResponseEntity.ok(
                activityService.searchActivities(keyword));
    }

    // Filter by category
    @GetMapping("/filter/category")
    public ResponseEntity<List<ActivityResponseDto>> filterByCategory(
            @RequestParam String category) {
        return ResponseEntity.ok(
                activityService.filterByCategory(category));
    }

    // Filter by location, maximum price and date
    @GetMapping("/filter")
    public ResponseEntity<List<ActivityResponseDto>> filterActivities(
            @RequestParam(required = false) String location,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date) {

        return ResponseEntity.ok(
                activityService.filterActivities(location, maxPrice, date));
    }

    // Get all activity categories
    @GetMapping("/categories")
    public ResponseEntity<List<String>> getAllCategories() {
        return ResponseEntity.ok(activityService.getAllCategories());
    }

    // Filter by date range: Today, Tomorrow, This Weekend
    @GetMapping("/filter/date-range")
    public ResponseEntity<List<ActivityResponseDto>> filterByDateRange(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate) {

        return ResponseEntity.ok(
                activityService.filterActivitiesByDateRange(
                        startDate, endDate));
    }

    
    @GetMapping("/filter/distance")
    public ResponseEntity<List<ActivityResponseDto>> filterByDistance(
            @RequestParam(defaultValue = "5") BigDecimal maxDistance) {

        return ResponseEntity.ok(
                activityService.filterActivitiesByDistance(maxDistance));
    }

    
    @GetMapping("/filter/tag")
    public ResponseEntity<List<ActivityResponseDto>> filterByTag(
            @RequestParam String tag) {

        return ResponseEntity.ok(
                activityService.filterActivitiesByTag(tag));
    }
}