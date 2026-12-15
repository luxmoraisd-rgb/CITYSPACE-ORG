
package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.UserBookingSettingsDao;
import app.dto.UserBookingSettingsResponse;
import app.mapper.UserBookingSettingsRowMapper;

@Repository
public class UserBookingSettingsDaoImpl
        implements UserBookingSettingsDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${user.settings.bookings.get}")
    private String getBookingsQuery;

    public UserBookingSettingsDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<UserBookingSettingsResponse> getBookingsByUserId(
            String userId) {

        return jdbcTemplate.query(
                getBookingsQuery,
                new UserBookingSettingsRowMapper(),
                userId
        );
    }
}
