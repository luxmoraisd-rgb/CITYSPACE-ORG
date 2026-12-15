
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDateTime;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.dto.response.NotificationResponse;

@Component
public class NotificationRowMapper implements RowMapper<NotificationResponse> {

    @Override
    public NotificationResponse mapRow(
            ResultSet rs, int rowNum) throws SQLException {

        NotificationResponse response = new NotificationResponse();

        response.setNotificationId(
                rs.getLong("notification_id"));

        response.setTitle(
                rs.getString("title"));

        response.setMessage(
                rs.getString("message"));

        response.setNotificationType(
                rs.getString("notification_type"));

        response.setIsRead(
                rs.getBoolean("is_read"));

        response.setReferenceId(
                rs.getString("reference_id"));

        // Handle nullable created_at
        Timestamp timestamp = rs.getTimestamp("created_at");

        LocalDateTime createdAt = timestamp != null
                ? timestamp.toLocalDateTime()
                : null;

        response.setCreatedAt(createdAt);

        return response;
    }
}
