
package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.UserNotificationSettingsDao;
import app.entity.UserNotificationSettings;
import app.mapper.UserNotificationSettingsRowMapper;

@Repository
public class UserNotificationSettingsDaoImpl
        implements UserNotificationSettingsDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${user.notification.get}")
    private String getNotificationQuery;

    @Value("${user.notification.update}")
    private String updateNotificationQuery;

    @Value("${user.notification.insert}")
    private String insertNotificationQuery;

    public UserNotificationSettingsDaoImpl(
            JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public UserNotificationSettings getNotificationSettings(
            String userId) {

        List<UserNotificationSettings> results =
                jdbcTemplate.query(
                        getNotificationQuery,
                        new UserNotificationSettingsRowMapper(),
                        userId
                );

        return results.isEmpty() ? null : results.get(0);
    }

    @Override
    public void saveNotificationSettings(
            String userId,
            boolean bookingUpdates,
            boolean eventReminders) {

        int updated = jdbcTemplate.update(
                updateNotificationQuery,
                bookingUpdates,
                eventReminders,
                userId
        );

        if (updated == 0) {
            jdbcTemplate.update(
                    insertNotificationQuery,
                    userId,
                    bookingUpdates,
                    eventReminders
            );
        }
    }
}
