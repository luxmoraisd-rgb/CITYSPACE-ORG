
package app.dao.impl;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import app.dao.EventDao;
import app.entity.Category;
import app.entity.Event;
import app.mapper.CategoryRowMapper;
import app.mapper.EventRowMapper;

@Repository
public class EventDaoimpl implements EventDao {

    private final JdbcTemplate jdbcTemplate;

    public EventDaoimpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Value("${event.getAllEvents}")
    private String getAllQuery;

    @Value("${event.getCategories}")
    private String categoriesQuery;

    @Value("${event.getEventById}")
    private String getByIdQuery;

    @Value("${event.getByCategory}")
    private String categoryQuery;

    @Value("${event.getBySubcategory}")
    private String subcategoryQuery;

    @Value("${event.getByLocation}")
    private String locationQuery;

    @Value("${event.searchByName}")
    private String searchQuery;

    @Value("${event.getByDate}")
    private String dateQuery;

    @Value("${event.getByVendor}")
    private String vendorQuery;

    @Value("${event.getByUser}")
    private String userQuery;

    @Value("${event.getNearby}")
    private String nearbyQuery;

    @Value("${event.create}")
    private String createQuery;

    @Value("${event.update}")
    private String updateQuery;

    @Value("${event.updateStatus}")
    private String statusQuery;

    @Value("${event.updateArtistDetails}")
    private String artistDetailsQuery;

    @Value("${event.updateTicketMultipliers}")
    private String ticketMultipliersQuery;

    @Value("${event.delete}")
    private String deleteQuery;

    @Value("${event.getActiveEvents}")
    private String getActiveEventsQuery;

    @Value("${event.getRatings}")
    private String getRatingsQuery;

    @Value("${event.incrementClickCount}")
    private String incrementClickCountQuery;

    @Value("${event.getGuidelinesByEventId}")
    private String getGuidelinesByEventIdQuery;

    @Value("${event.getTicketCategoriesByEventId}")
    private String getTicketCategoriesByEventIdQuery;

    @Autowired(required = false)
    private EventRowMapper eventRowMapper;

    private final RowMapper<Event> rowMapper = new RowMapper<Event>() {
        @Override
        public Event mapRow(ResultSet rs, int rowNum)
                throws SQLException {
            Event e = new Event();

            String eventId = rs.getString("id");
            e.setId(eventId);
            e.setEventId(eventId);
            e.setVendorId(rs.getString("vendor_id"));
            e.setUserId(rs.getString("user_id"));
            e.setEventName(rs.getString("event_name"));
            e.setEventDate(rs.getString("event_date"));
            e.setEventLocation(rs.getString("event_location"));
            e.setEventDescription(rs.getString("event_description"));

            String rawImages = rs.getString("event_images");
            if (rawImages != null && !rawImages.isBlank()) {
                String trimmedImages = rawImages.trim();
                if (trimmedImages.startsWith("[")) {
                    try {
                        java.util.List<String> parsedImages = new com.fasterxml.jackson.databind.ObjectMapper()
                                .readValue(
                                        trimmedImages,
                                        new com.fasterxml.jackson.core.type.TypeReference<java.util.List<String>>() {});
                        e.setEventImages(parsedImages);
                    } catch (Exception ex) {
                        e.setEventImage(trimmedImages);
                    }
                } else {
                    e.setEventImage(trimmedImages);
                }
            } else {
                e.setEventImages(java.util.Collections.emptyList());
            }

            e.setEventStatus(rs.getString("event_status"));

            double ratingVal = rs.getDouble("rating");
            boolean ratingWasNull = rs.wasNull();
            try {
                double reviewAverage = rs.getDouble("review_average");
                if (!rs.wasNull()) {
                    ratingVal = reviewAverage;
                    ratingWasNull = false;
                }
            } catch (SQLException ignored) {
                // Queries without a calculated review average keep the stored event rating.
            }
            e.setRating(ratingWasNull ? null : ratingVal);

            e.setEventPrice(rs.getBigDecimal("event_price"));

            double latVal = rs.getDouble("latitude");
            e.setLatitude(rs.wasNull() ? null : latVal);

            double lonVal = rs.getDouble("longitude");
            e.setLongitude(rs.wasNull() ? null : lonVal);

            e.setCategoryId(rs.getString("category_id"));
            e.setCategoryName(rs.getString("category_name"));

            // These columns must exist in your event table.
            try {
                e.setEventTime(rs.getString("event_time"));
                e.setSubcategoryId(rs.getString("subcategory_id"));
                e.setSubcategoryName(rs.getString("subcategory_name"));
                e.setArtistName(rs.getString("artist_name"));
                e.setArtistBio(rs.getString("artist_bio"));
                e.setArtistImage(rs.getString("artist_image"));
                e.setArtistHighlights(rs.getString("artist_highlights"));

                double vip = rs.getDouble("vip_multiplier");
                if (!rs.wasNull()) e.setVipMultiplier(vip);

                double premium = rs.getDouble("premium_multiplier");
                if (!rs.wasNull()) e.setPremiumMultiplier(premium);

                e.setDurationMinutes(rs.getObject("duration_minutes", Integer.class));
                e.setAgeLimit(rs.getString("age_limit"));
            } catch (SQLException ignored) {
                // Optional columns can be mapped after schema verification.
            }

            try {
                e.setVenueName(rs.getString("venue_name"));
            } catch (SQLException ignored) {}
            try {
                e.setAddress(rs.getString("address"));
            } catch (SQLException ignored) {}
            try {
                e.setOrganizer(rs.getString("organizer"));
            } catch (SQLException ignored) {}
            try {
                e.setShortDescription(rs.getString("short_description"));
            } catch (SQLException ignored) {}

            return e;
        }
    };

    private final CategoryRowMapper categoryRowMapper = new CategoryRowMapper();

    @Override
    public List<Event> getAllEvents() {
        return jdbcTemplate.query(getAllQuery, rowMapper);
    }

    @Override
    public List<Category> getEventCategories() {
        return jdbcTemplate.query(categoriesQuery, categoryRowMapper);
    }

    @Override
    public Event getEventById(String eventId) {
        List<Event> list = jdbcTemplate.query(
                getByIdQuery, rowMapper, eventId);
        return list.isEmpty() ? null : list.get(0);
    }

    @Override
    public List<Event> getEventsByCategory(String categoryId) {
        return jdbcTemplate.query(
                categoryQuery,
                rowMapper,
                categoryId,
                categoryId,
                categoryId,
                categoryId);
    }

    @Override
    public List<Event> getEventsBySubcategory(String subcategoryId) {
        return jdbcTemplate.query(
                subcategoryQuery, rowMapper, subcategoryId);
    }

    @Override
    public List<Event> getEventsByLocation(String location) {
        return jdbcTemplate.query(locationQuery, rowMapper, location);
    }

    @Override
    public List<Event> searchEventsByName(String name) {
        return jdbcTemplate.query(
                searchQuery, rowMapper, "%" + name + "%");
    }

    @Override
    public List<Event> getEventsByDate(
            String fromDate, String toDate) {
        return jdbcTemplate.query(
                dateQuery, rowMapper, fromDate, toDate);
    }

    @Override
    public List<Event> getEventsByVendor(String vendorId) {
        return jdbcTemplate.query(vendorQuery, rowMapper, vendorId);
    }

    @Override
    public List<Event> getEventsByUser(String userId) {
        return jdbcTemplate.query(userQuery, rowMapper, userId);
    }


    @Override
    public List<Event> getNearbyEvents(
        double latitude, double longitude, double radiusKm) {

    return jdbcTemplate.query(
            nearbyQuery,
            rowMapper,
            latitude,
            longitude,
            latitude,
            radiusKm
    		);
    }


    @Override
    public String createEvent(Event e) {
        int result = jdbcTemplate.update(
                createQuery,
                e.getEventId(),
                e.getVendorId(),
                e.getUserId(),
                e.getEventName(),
                e.getEventDate(),
                e.getEventLocation(),
                e.getEventDescription(),
                e.getEventImage(),
                e.getEventStatus(),
                e.getRating(),
                e.getEventPrice(),
                e.getLatitude(),
                e.getLongitude(),
                e.getCategoryId(),
                e.getCategoryName(),
                e.getSubcategoryId(),
                e.getSubcategoryName(),
                e.getCreatedBy()
        );

        return result > 0 ? "Event created successfully"
                          : "Event creation failed";
    }

    @Override
    public String updateEvent(Event e) {
        int result = jdbcTemplate.update(
                updateQuery,
                e.getVendorId(),
                e.getUserId(),
                e.getEventName(),
                e.getEventDate(),
                e.getEventLocation(),
                e.getEventDescription(),
                e.getEventImage(),
                e.getEventStatus(),
                e.getRating(),
                e.getEventPrice(),
                e.getLatitude(),
                e.getLongitude(),
                e.getCategoryId(),
                e.getCategoryName(),
                e.getSubcategoryId(),
                e.getSubcategoryName(),
                e.getUpdatedBy(),
                e.getEventId()
        );

        return result > 0 ? "Event updated successfully"
                          : "Event not found";
    }

    @Override
    public String updateEventStatus(String eventId, String status) {
        int result = jdbcTemplate.update(statusQuery, status, eventId);
        return result > 0 ? "Event status updated successfully"
                          : "Event not found";
    }

    @Override
    public String updateArtistDetails(String eventId, Event e) {
        int result = jdbcTemplate.update(
                artistDetailsQuery,
                e.getArtistName(),
                e.getArtistBio(),
                e.getArtistImage(),
                e.getArtistHighlights(),
                e.getUpdatedBy(),
                eventId
        );

        return result > 0 ? "Artist details updated successfully"
                          : "Event not found";
    }

    @Override
    public String updateTicketMultipliers(
            String eventId, Double vipMultiplier,
            Double premiumMultiplier) {
        int result = jdbcTemplate.update(
                ticketMultipliersQuery,
                vipMultiplier, premiumMultiplier, eventId);
        return result > 0 ? "Ticket multipliers updated successfully"
                          : "Event not found";
    }

    @Override
    public String deleteEvent(String eventId) {
        int result = jdbcTemplate.update(deleteQuery, eventId);
        return result > 0 ? "Event deleted successfully" : "Event not found";
    }

    @Override
    public Map<String, Object> getEventGuidelines(String eventId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
            getGuidelinesByEventIdQuery,
            eventId
        );
        return rows.isEmpty() ? Collections.emptyMap() : rows.get(0);
    }

    @Override
    public List<Map<String, Object>> getEventTicketCategories(String eventId) {
        return jdbcTemplate.queryForList(
            getTicketCategoriesByEventIdQuery,
            eventId
        );
    }

    @Override
    public List<Event> getActiveEvents() {
        RowMapper<Event> mapper = eventRowMapper != null ? eventRowMapper : rowMapper;
        return jdbcTemplate.query(getActiveEventsQuery, mapper);
    }

    @Override
    public void incrementClickCount(String eventId) {
        jdbcTemplate.update(incrementClickCountQuery, eventId);
    }

    @Override
    public List<Double> getRatingsByEventId(String eventId) {
        return jdbcTemplate.query(
                getRatingsQuery,
                (rs, rowNum) -> rs.getObject("rating", Double.class),
                eventId
        );
    }
}
