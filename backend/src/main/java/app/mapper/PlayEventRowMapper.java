package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.dto.PlayEventResponseDto;

@Component
public class PlayEventRowMapper implements RowMapper<PlayEventResponseDto> {

    @Override
    public PlayEventResponseDto mapRow(ResultSet rs, int rowNum)
            throws SQLException {

        PlayEventResponseDto event = new PlayEventResponseDto();

        event.setId(rs.getString("id"));
        event.setCategoryId(rs.getString("category_id"));
        event.setCategoryName(rs.getString("category_name"));
        event.setEventName(rs.getString("event_name"));
        event.setEventLocation(rs.getString("event_location"));
        event.setEventDate(rs.getString("event_date"));
        event.setEventImage(rs.getString("event_image"));
        event.setEventTime(rs.getString("event_time"));
        event.setPrice(rs.getBigDecimal("price"));

        double latitude = rs.getDouble("latitude");
        event.setLatitude(rs.wasNull() ? null : latitude);

        double longitude = rs.getDouble("longitude");
        event.setLongitude(rs.wasNull() ? null : longitude);

        event.setEventDescription(rs.getString("event_description"));
        event.setStatus(rs.getString("status"));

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
        event.setPlayVenueId(rs.getString("play_venue_id"));

        return event;
    }
}