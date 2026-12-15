
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;

import org.springframework.jdbc.core.RowMapper;

import app.dto.UserBookingSettingsResponse;

public class UserBookingSettingsRowMapper
        implements RowMapper<UserBookingSettingsResponse> {

    @Override
    public UserBookingSettingsResponse mapRow(
            ResultSet rs, int rowNum) throws SQLException {

        UserBookingSettingsResponse response =
                new UserBookingSettingsResponse();

        response.setBookingId(rs.getString("id"));
        response.setActivityId(rs.getString("activity_id"));
        response.setBookingStatus(rs.getString("booking_status"));
        response.setSlotId(rs.getString("slot_id"));

        Timestamp createdAt = rs.getTimestamp("created_at");

        if (createdAt != null) {
            response.setCreatedAt(createdAt.toLocalDateTime());
        }

        return response;
    }
}
