
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.dto.BookingTodayDto;

@Component
public class BookingTodayRowMapper implements RowMapper<BookingTodayDto> {

    @Override
    public BookingTodayDto mapRow(ResultSet rs, int rowNum) throws SQLException {

        BookingTodayDto dto = new BookingTodayDto();

        dto.setBookingId(rs.getString("booking_id"));
        dto.setCustomerName(rs.getString("customer_name"));
        dto.setEventName(rs.getString("event_name"));
        dto.setNumberOfGuests(rs.getInt("number_of_tickets"));
        dto.setBookingDate(rs.getString("booking_date"));
        dto.setBookingStatus(rs.getString("status"));
        dto.setAmount(rs.getBigDecimal("amount"));

        return dto;
    }
}
