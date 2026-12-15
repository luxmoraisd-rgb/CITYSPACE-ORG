
package app.Controller;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import app.Service.EventService;
import app.dto.CategoryResponse;
import app.entity.Event;

@RestController
@RequestMapping("/api/events")
public class Eventcontroller {

    private final EventService eventService;
    private final JdbcTemplate jdbcTemplate;

    public Eventcontroller(EventService eventService, JdbcTemplate jdbcTemplate) {
        this.eventService = eventService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public List<Event> getAllEvents() {
        return eventService.getAllEvents();
    }

    @GetMapping("/categories")
    public List<CategoryResponse> getEventCategories(
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) String location,
            @RequestParam(defaultValue = "10") double radius) {
        return eventService.getEventCategories(latitude, longitude, radius, location);
    }

    @GetMapping("/{eventId}")
    public Event getEventById(@PathVariable String eventId) {
        return eventService.getEventById(eventId);
    }

    @GetMapping("/category/{categoryId}")
    public List<Event> getByCategory(@PathVariable String categoryId) {
        return eventService.getEventsByCategory(categoryId);
    }

    @GetMapping("/subcategory/{subcategoryId}")
    public List<Event> getBySubcategory(
            @PathVariable String subcategoryId) {
        return eventService.getEventsBySubcategory(subcategoryId);
    }

    @GetMapping("/location/{location}")
    public List<Event> getByLocation(@PathVariable String location) {
        return eventService.getEventsByLocation(location);
    }

    @GetMapping("/search")
    public List<Event> search(@RequestParam String name) {
        return eventService.searchEventsByName(name);
    }

    @GetMapping("/date")
    public List<Event> getByDate(
            @RequestParam String from,
            @RequestParam String to) {
        return eventService.getEventsByDate(from, to);
    }

    @GetMapping("/vendor/{vendorId}")
    public List<Event> getByVendor(@PathVariable String vendorId) {
        return eventService.getEventsByVendor(vendorId);
    }

    @GetMapping("/user/{userId}")
    public List<Event> getByUser(@PathVariable String userId) {
        return eventService.getEventsByUser(userId);
    }

    @GetMapping("/nearby")
    public List<Event> getNearby(
            @RequestParam double latitude,
            @RequestParam double longitude,
            @RequestParam(defaultValue = "10") double radiusKm) {
        return eventService.getNearbyEvents(
                latitude, longitude, radiusKm);
    }

    @PostMapping
    public String create(@RequestBody Event event) {
        return eventService.createEvent(event);
    }

    @PutMapping("/{eventId}")
    public String update(
            @PathVariable String eventId,
            @RequestBody Event event) {
        event.setEventId(eventId);
        return eventService.updateEvent(event);
    }

    @PutMapping("/{eventId}/status")
    public String updateStatus(
            @PathVariable String eventId,
            @RequestParam String status) {
        return eventService.updateEventStatus(eventId, status);
    }

    @PutMapping("/{eventId}/artist-details")
    public String updateArtistDetails(
            @PathVariable String eventId,
            @RequestBody Event event) {
        return eventService.updateArtistDetails(eventId, event);
    }

    @PutMapping("/{eventId}/ticket-multipliers")
    public String updateTicketMultipliers(
            @PathVariable String eventId,
            @RequestParam Double vipMultiplier,
            @RequestParam Double premiumMultiplier) {
        return eventService.updateTicketMultipliers(
                eventId, vipMultiplier, premiumMultiplier);
    }

    @DeleteMapping("/{eventId}")
    public String deleteEvent(@PathVariable String eventId) {
        return eventService.deleteEvent(eventId);
    }
}
