
package app.dao;

import java.util.List;
import java.util.Map;
import app.entity.Category;
import app.entity.Event;

public interface EventDao {

    List<Event> getAllEvents();

    List<Category> getEventCategories();

    Event getEventById(String eventId);

    List<Event> getEventsByCategory(String categoryId);

    List<Event> getEventsBySubcategory(String subcategoryId);

    List<Event> getEventsByLocation(String location);

    List<Event> searchEventsByName(String name);

    List<Event> getEventsByDate(String fromDate, String toDate);

    List<Event> getEventsByVendor(String vendorId);

    List<Event> getEventsByUser(String userId);

    List<Event> getNearbyEvents(
            double latitude, double longitude, double radiusKm);

    String createEvent(Event event);

    String updateEvent(Event event);

    String deleteEvent(String eventId);

    String updateEventStatus(String eventId, String status);

    String updateArtistDetails(String eventId, Event event);

    String updateTicketMultipliers(
            String eventId,
            Double vipMultiplier,
            Double premiumMultiplier);

    Map<String, Object> getEventGuidelines(String eventId);

    List<Map<String, Object>> getEventTicketCategories(String eventId);

    List<Event> getActiveEvents();

    void incrementClickCount(String eventId);

    List<Double> getRatingsByEventId(String eventId);
}
