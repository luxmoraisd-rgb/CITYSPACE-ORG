package app.dao.impl;

import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.BookingConfirmationDao;

@Repository
public class BookingConfirmationDaoImpl implements BookingConfirmationDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${booking.confirmation.getBooking}")
    private String getBookingQuery;

    @Value("${booking.confirmation.getPayment}")
    private String getPaymentQuery;

    @Value("${booking.confirmation.updateStatus}")
    private String updateStatusQuery;

    public BookingConfirmationDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public Optional<Map<String, Object>> findBookingById(String bookingId) {
        return jdbcTemplate.queryForList(getBookingQuery, bookingId)
                .stream()
                .findFirst();
    }

    @Override
    public Optional<Map<String, Object>> findPaymentByBookingId(String bookingId) {
        return jdbcTemplate.queryForList(getPaymentQuery, bookingId)
                .stream()
                .findFirst();
    }

    @Override
    public boolean updateBookingStatus(String bookingId, String status) {
        return jdbcTemplate.update(updateStatusQuery, status, bookingId) > 0;
    }
}

