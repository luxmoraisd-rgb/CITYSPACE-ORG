package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.Event;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;









@Component
public class EventRowMapper implements RowMapper<Event> {
	
	@Autowired
	private ObjectMapper objectMapper;

    @Override
    public Event mapRow(ResultSet rs, int rowNum) throws SQLException {

        Event event = new Event();

        event.setId(rs.getString("id"));

        event.setVendorId(rs.getString("vendor_id"));

        event.setUserId(rs.getString("user_id"));

        event.setEventDate(rs.getString("event_date"));

        event.setEventName(rs.getString("event_name"));

        event.setCategoryId(rs.getString("category_id"));

       
        event.setEventImages(readImageList(rs.getString("event_images")));
        event.setEventLocation(rs.getString("event_location"));

        event.setEventDescription(rs.getString("event_description"));

        event.setEventStatus(rs.getString("event_status"));

    

        event.setEventPrice(rs.getBigDecimal("event_price"));
        
        
       
        
        
        event.setPhoneNo(rs.getString("phone_no"));
       
       
        event.setEventTime(rs.getString("event_time"));
        event.setMostVisited(rs.getObject("most_visited", Long.class));
        event.setRating(rs.getObject("rating", Double.class));
        event.setLatitude(rs.getDouble("latitude"));

        event.setLongitude(rs.getDouble("longitude"));

        event.setCategoryName(rs.getString("category_name"));

        if (rs.getTimestamp("created_at") != null) {
            event.setCreatedAt(
                rs.getTimestamp("created_at").toLocalDateTime()
            );
        }

        event.setCreatedBy(rs.getString("created_by"));

        if (rs.getTimestamp("updated_at") != null) {
            event.setUpdatedAt(
                rs.getTimestamp("updated_at").toLocalDateTime()
            );
        }

        event.setUpdatedBy(rs.getString("updated_by"));

        try {
            rs.findColumn("venue_name");
            event.setVenueName(rs.getString("venue_name"));
        } catch (SQLException ignored) {}
        try {
            rs.findColumn("address");
            event.setAddress(rs.getString("address"));
        } catch (SQLException ignored) {}
        try {
            rs.findColumn("organizer");
            event.setOrganizer(rs.getString("organizer"));
        } catch (SQLException ignored) {}
        try {
            rs.findColumn("duration_minutes");
            event.setDurationMinutes(rs.getObject("duration_minutes", Integer.class));
        } catch (SQLException ignored) {}
        try {
            rs.findColumn("age_limit");
            event.setAgeLimit(rs.getString("age_limit"));
        } catch (SQLException ignored) {}
        try {
            rs.findColumn("short_description");
            event.setShortDescription(rs.getString("short_description"));
        } catch (SQLException ignored) {}

        return event;
    }

    private List<String> readImageList(String rawImages) {
        if (rawImages == null || rawImages.isBlank()) {
            return List.of();
        }

        String value = rawImages.trim();
        try {
            List<String> images = objectMapper.readValue(
                    value,
                    new TypeReference<List<String>>() {}
            );
            return images == null
                    ? List.of()
                    : images.stream()
                            .filter(image -> image != null && !image.isBlank())
                            .map(String::trim)
                            .toList();
        } catch (JsonProcessingException e) {
            if (value.startsWith("[") || value.startsWith("{")) {
                return List.of();
            }

            try {
                String image = objectMapper.readValue(value, String.class);
                return image == null || image.isBlank()
                        ? List.of()
                        : List.of(image.trim());
            } catch (JsonProcessingException scalarError) {
                return List.of(value);
            }
        }
    }
}