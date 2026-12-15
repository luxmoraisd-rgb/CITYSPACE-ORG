package app;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import app.dao.impl.ActivityBookingDaoImpl;
import app.entity.Booking;
import app.exception.BookingNotAvailableException;

class ActivityBookingCapacityTest {

    private JdbcTemplate jdbcTemplate;
    private ActivityBookingDaoImpl bookingDao;
    private Booking booking;

    @BeforeEach
    void setUp() {
        jdbcTemplate = org.mockito.Mockito.mock(JdbcTemplate.class);
        bookingDao = new ActivityBookingDaoImpl(jdbcTemplate);
        ReflectionTestUtils.setField(bookingDao, "insertBooking", "insert-booking");

        booking = new Booking();
        booking.setId("activity-1");
        booking.setNumberOfGuests(2);
        booking.setTicketCategoryId("category-1");
    }

    @Test
    void preventsBookingWhenTicketCategoryHasNoRemainingCapacity() {
        when(jdbcTemplate.queryForObject(
                contains("activity_ticket_categories"),
                eq(Integer.class),
                eq("category-1"),
                eq("activity-1"))).thenReturn(1);
        when(jdbcTemplate.update(
                contains("SET available_capacity = available_capacity -"),
                eq(2),
                eq("category-1"),
                eq("activity-1"),
                eq(2))).thenReturn(0);

        assertThrows(BookingNotAvailableException.class,
                () -> bookingDao.save(booking));

        verify(jdbcTemplate, never()).update(eq("insert-booking"),
                org.mockito.ArgumentMatchers.<Object[]>any());
    }

    @Test
    void preventsBookingWhenSlotHasNoRemainingSeats() {
        booking.setSlotId("slot-1");
        when(jdbcTemplate.queryForObject(
                contains("activity_slots WHERE"),
                eq(Integer.class),
                eq("slot-1"),
                eq("activity-1"))).thenReturn(1);
        when(jdbcTemplate.update(
                contains("SET available_seats = available_seats -"),
                eq(2),
                eq("slot-1"),
                eq("activity-1"),
                eq(2))).thenReturn(0);

        assertThrows(BookingNotAvailableException.class,
                () -> bookingDao.save(booking));

        verify(jdbcTemplate, never()).update(
                contains("SET available_capacity = available_capacity -"),
                eq(2),
                eq("category-1"),
                eq("activity-1"),
                eq(2));
    }
}
