
package app.service.impl;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import app.dao.EventDao;
import app.dto.CategoryResponse;
import app.entity.Category;
import app.entity.Event;
import app.service.EventService;
import app.util.CommonEventUtil;
import app.util.DistanceCalculator;
import app.util.LocationUtil;

@Service
public class EventServiceimpl implements EventService {

    
    @Autowired
    private CommonEventUtil commonEventUtil;

    private final EventDao eventDao;

    public EventServiceimpl(EventDao eventDao) {
        this.eventDao = eventDao;
    }

    public static boolean isEventOnly(Event event) {
        if (event == null) {
            return false;
        }

        String id = event.getId() != null ? event.getId().trim().toUpperCase() : "";
        if (id.startsWith("CSDIN") || id.startsWith("DIN") ||
            id.startsWith("CSSTR") || id.startsWith("CSPLY") || id.startsWith("CSACT")) {
            return false;
        }

        String category = event.getCategoryName() != null ? event.getCategoryName().trim().toLowerCase() : "";
        if (category.contains("dining") || category.contains("restaurant") ||
            category.equals("stores") || category.equals("store") ||
            category.equals("play") ||
            category.equals("activities") || category.equals("activity")) {
            return false;
        }

        String subcategory = event.getSubcategoryName() != null ? event.getSubcategoryName().trim().toLowerCase() : "";
        if (subcategory.contains("dining") || subcategory.contains("restaurant") ||
            subcategory.equals("stores") || subcategory.equals("store") ||
            subcategory.equals("play") ||
            subcategory.equals("activities") || subcategory.equals("activity")) {
            return false;
        }

        String name = event.getEventName() != null ? event.getEventName().trim().toLowerCase() : "";
        if (name.contains("fine dining") || name.contains("buffet lunch") || name.contains("buffet dinner") || name.contains("candlelight dinner")) {
            return false;
        }

        return true;
    }

    private List<Event> filterPresentOrFutureEvents(List<Event> events) {
        if (events == null) {
            return List.of();
        }
        return events.stream()
                .filter(event -> event != null && isEventOnly(event) && CommonEventUtil.isPresentOrFutureDate(event.getEventDate()))
                .toList();
    }

    @Override
    public List<Event> getAllEvents() {
        return filterPresentOrFutureEvents(eventDao.getAllEvents());
    }

    @Override
    public List<CategoryResponse> getEventCategories(
            Double latitude, Double longitude, double radiusKm, String location) {
        if ((latitude == null) != (longitude == null)) {
            throw new IllegalArgumentException("Latitude and longitude must be provided together");
        }
        if (latitude != null && (latitude < -90 || latitude > 90)) {
            throw new IllegalArgumentException("Latitude must be between -90 and 90");
        }
        if (longitude != null && (longitude < -180 || longitude > 180)) {
            throw new IllegalArgumentException("Longitude must be between -180 and 180");
        }
        if (latitude != null && longitude != null && radiusKm <= 0) {
            throw new IllegalArgumentException("Radius must be greater than 0");
        }

        List<Category> rawCategories = eventDao.getEventCategories();
        List<Category> allCategories = rawCategories != null ? rawCategories : List.of();
        if (allCategories.isEmpty()) {
            return List.of();
        }

        boolean hasLocationFilter = LocationUtil.isSpecificLocationFilter(location);
        List<Category> filtered;

        if (hasLocationFilter) {
            List<Event> matchingEvents = getAllEvents().stream()
                    .filter(ev -> matchesEventLocation(ev, location))
                    .toList();

            filtered = allCategories.stream()
                    .filter(cat -> {
                        String catLocation = cat.getLocation();
                        if (catLocation != null && !catLocation.isBlank()) {
                            return LocationUtil.matchesCityLocation(catLocation, location);
                        }
                        return matchesAnyEvent(cat, matchingEvents);
                    })
                    .toList();
        } else if (latitude != null && longitude != null) {
            List<Event> nearbyEvents = getAllEvents().stream()
                    .filter(ev -> ev.getLatitude() != null && ev.getLongitude() != null)
                    .filter(ev -> DistanceCalculator.calculateDistance(
                            latitude, longitude, ev.getLatitude(), ev.getLongitude()) <= radiusKm)
                    .toList();

            if (nearbyEvents.isEmpty()) {
                filtered = List.of();
            } else {
                filtered = allCategories.stream()
                        .filter(cat -> {
                            String catLocation = cat.getLocation();
                            if (catLocation != null && !catLocation.isBlank()) {
                                return nearbyEvents.stream()
                                        .anyMatch(ev -> matchesEventLocation(ev, catLocation));
                            }
                            return matchesAnyEvent(cat, nearbyEvents);
                        })
                        .toList();
            }
        } else {
            filtered = allCategories;
        }

        Map<String, Category> deduplicated = new LinkedHashMap<>();
        for (Category cat : filtered) {
            if (cat == null || cat.getCategoryName() == null || cat.getCategoryName().isBlank()) {
                continue;
            }
            String trimmedName = cat.getCategoryName().trim();
            if ("events".equalsIgnoreCase(trimmedName)) {
                continue;
            }
            String key = trimmedName.toLowerCase(Locale.ROOT);
            Category existing = deduplicated.get(key);
            if (existing == null || ((existing.getCategoryImage() == null || existing.getCategoryImage().isBlank())
                    && cat.getCategoryImage() != null && !cat.getCategoryImage().isBlank())) {
                deduplicated.put(key, cat);
            }
        }

        return new ArrayList<>(deduplicated.values()).stream()
                .map(cat -> new CategoryResponse(
                        cat.getCategoryId(),
                        cat.getCategoryName().trim(),
                        cat.getCategoryImage(),
                        cat.getLocation()))
                .toList();
    }

    private static boolean matchesEventLocation(Event event, String targetLocation) {
        if (event == null) {
            return false;
        }
        String eventLoc = event.getEventLocation();
        if (eventLoc != null && !eventLoc.isBlank()
                && LocationUtil.matchesCityLocation(eventLoc, targetLocation)) {
            return true;
        }
        String address = event.getAddress();
        return address != null && !address.isBlank()
                && LocationUtil.matchesCityLocation(address, targetLocation);
    }

    private static boolean matchesAnyEvent(Category category, List<Event> events) {
        if (category == null || events == null || events.isEmpty()) {
            return false;
        }
        String catId = category.getCategoryId() != null ? category.getCategoryId().trim() : "";
        String catName = category.getCategoryName() != null ? category.getCategoryName().trim() : "";

        return events.stream().anyMatch(ev -> {
            if (!catId.isEmpty() && catId.equalsIgnoreCase(
                    ev.getCategoryId() != null ? ev.getCategoryId().trim() : "")) {
                return true;
            }
            if (!catName.isEmpty()) {
                String evCat = ev.getCategoryName() != null ? ev.getCategoryName().trim() : "";
                String evSub = ev.getSubcategoryName() != null ? ev.getSubcategoryName().trim() : "";
                return catName.equalsIgnoreCase(evCat) || catName.equalsIgnoreCase(evSub);
            }
            return false;
        });
    }

    @Override
    public Event getEventById(String eventId) {
        Event event = eventDao.getEventById(eventId);
        if (event == null || !isEventOnly(event)) {
            return null;
        }
        commonEventUtil.incrementClickCount(eventId);
        return event;
    }

    @Override
    public List<Event> getEventsByCategory(String categoryId) {
        if (categoryId == null || categoryId.isBlank()) {
            throw new IllegalArgumentException("Category must not be empty");
        }

        return filterPresentOrFutureEvents(eventDao.getEventsByCategory(categoryId.trim()));
    }

    @Override
    public List<Event> getEventsBySubcategory(String subcategoryId) {
        return filterPresentOrFutureEvents(eventDao.getEventsBySubcategory(subcategoryId));
    }

    @Override
    public List<Event> getEventsByLocation(String location) {
        return filterPresentOrFutureEvents(eventDao.getEventsByLocation(location));
    }

    @Override
    public List<Event> searchEventsByName(String name) {
        return filterPresentOrFutureEvents(eventDao.searchEventsByName(name));
    }

    @Override
    public List<Event> getEventsByDate(String fromDate, String toDate) {
        return filterPresentOrFutureEvents(eventDao.getEventsByDate(fromDate, toDate));
    }

    @Override
    public List<Event> getEventsByVendor(String vendorId) {
        return eventDao.getEventsByVendor(vendorId);
    }

    @Override
    public List<Event> getEventsByUser(String userId) {
        return eventDao.getEventsByUser(userId);
    }

    @Override
    public List<Event> getNearbyEvents(
            double latitude, double longitude, double radiusKm) {
        return filterPresentOrFutureEvents(eventDao.getNearbyEvents(latitude, longitude, radiusKm));
    }

    @Override
    public String createEvent(Event event) {
        return eventDao.createEvent(event);
    }

    @Override
    public String updateEvent(Event event) {
        return eventDao.updateEvent(event);
    }

    @Override
    public String deleteEvent(String eventId) {
        return eventDao.deleteEvent(eventId);
    }

    @Override
    public String updateEventStatus(String eventId, String status) {
        return eventDao.updateEventStatus(eventId, status);
    }

    @Override
    public String updateArtistDetails(String eventId, Event event) {
        return eventDao.updateArtistDetails(eventId, event);
    }

    @Override
    public String updateTicketMultipliers(
            String eventId,
            Double vipMultiplier,
            Double premiumMultiplier) {

        return eventDao.updateTicketMultipliers(
                eventId, vipMultiplier, premiumMultiplier);
    }

    @Override
    public Map<String, Object> getEventGuidelines(String eventId) {
        return eventDao.getEventGuidelines(eventId);
    }

    @Override
    public List<Map<String, Object>> getEventTicketCategories(String eventId) {
        return eventDao.getEventTicketCategories(eventId);
    }
}
