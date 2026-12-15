
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;

import app.entity.UserNotificationSettings;

public class UserNotificationSettingsRowMapper
        implements RowMapper<UserNotificationSettings> {

    @Override
    public UserNotificationSettings mapRow(
            ResultSet rs, int rowNum) throws SQLException {

        UserNotificationSettings settings =
                new UserNotificationSettings();

        settings.setUserId(rs.getString("user_id"));
        settings.setBookingUpdates(
                rs.getBoolean("booking_updates"));
        settings.setEventReminders(
                rs.getBoolean("event_reminders"));

        return settings;
    }
}
