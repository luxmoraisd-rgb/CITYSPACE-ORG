package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.Booking;

@Component
public class BookingRowMapper implements RowMapper<Booking> {

    @Override
    public Booking mapRow(
            ResultSet rs,
            int rowNum) throws SQLException {

        Booking booking = new Booking();

        booking.setBookingId(
                rs.getString("booking_id"));

        booking.setUserId(
                rs.getString("user_id"));

        // Database event_id → Booking Id field
        booking.setId(
                rs.getString("id"));

        booking.setVendorId(
                rs.getString("vendor_id"));

        booking.setBookingDate(
                rs.getString("booking_date"));

        booking.setSlotId(
                rs.getString("slot_id"));

        booking.setNumberOfGuests(
                rs.getInt("number_of_guests"));

       

        booking.setBookingStatus(
                rs.getString("booking_status"));

        booking.setTotalAmount(
                rs.getBigDecimal("total_amount"));

        // Handle NULL created_at
        Timestamp createdAt =
                rs.getTimestamp("created_at");

        if (createdAt != null) {
            booking.setCreatedAt(
                    createdAt.toLocalDateTime());
        }

        booking.setCreatedBy(
                rs.getString("created_by"));

        // Handle NULL updated_at
        Timestamp updatedAt =
                rs.getTimestamp("updated_at");

        if (updatedAt != null) {
            booking.setUpdatedAt(
                    updatedAt.toLocalDateTime());
        }

        booking.setUpdatedBy(
                rs.getString("updated_by"));

        return booking;
    }
}



