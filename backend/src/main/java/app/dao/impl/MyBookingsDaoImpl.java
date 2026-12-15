package app.dao.impl;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.MyBookingsDao;

@Repository
public class MyBookingsDaoImpl implements MyBookingsDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${myBookings.getByUserId}")
    private String getByUserIdQuery;

    @Value("${myBookings.getByUserAndBookingId}")
    private String getByUserAndBookingIdQuery;

    public MyBookingsDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<Map<String, Object>> findBookingsByUserId(String userId) {
        return jdbcTemplate.queryForList(getByUserIdQuery, userId);
    }

    @Override
    public Optional<Map<String, Object>> findBookingByUserIdAndBookingId(
            String userId,
            String bookingId) {
        return jdbcTemplate.queryForList(getByUserAndBookingIdQuery, userId, bookingId)
                .stream()
                .findFirst();
    }
}

