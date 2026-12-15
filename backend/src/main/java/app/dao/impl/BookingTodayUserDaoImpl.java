package app.dao.impl;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.PropertySource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.BookingTodayUserDao;
import app.dto.BookingTodayDto;
import app.mapper.BookingTodayRowMapper;

@Repository
@PropertySource("classpath:Sql.properties")
public class BookingTodayUserDaoImpl
        implements BookingTodayUserDao {

    private final JdbcTemplate jdbcTemplate;

    private final BookingTodayRowMapper bookingTodayRowMapper;

    @Value("${booking.getTodayBookingsByUser}")
    private String getTodayBookingsByUserQuery;

    public BookingTodayUserDaoImpl(
            JdbcTemplate jdbcTemplate,
            BookingTodayRowMapper bookingTodayRowMapper) {

        this.jdbcTemplate = jdbcTemplate;
        this.bookingTodayRowMapper = bookingTodayRowMapper;
    }

    @Override
    public List<BookingTodayDto> getTodayBookings(
            String userId, LocalDate date) {

        return jdbcTemplate.query(
                getTodayBookingsByUserQuery,
                bookingTodayRowMapper,
                userId,
                java.sql.Date.valueOf(date)
        );
    }
}