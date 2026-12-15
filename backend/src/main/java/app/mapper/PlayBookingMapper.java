
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;

import app.dto.PlayBookingResponse;

public class PlayBookingMapper {

    private PlayBookingMapper() {
    }

    public static RowMapper<PlayBookingResponse> responseMapper() {

        return (ResultSet rs, int rowNum) -> {

            PlayBookingResponse response = new PlayBookingResponse();

            response.setBookingId(rs.getString("booking_id"));
            response.setVendorId(rs.getString("vendor_id"));
            response.setUserId(rs.getString("user_id"));
            response.setCustomerName(rs.getString("customer_name"));
            response.setMobileNumber(rs.getString("mobile_number"));
            response.setEmail(rs.getString("email"));
            response.setState(rs.getString("state"));
            response.setBookingDetails(rs.getString("booking_details"));

            if (rs.getDate("booking_date") != null) {
                response.setBookingDate(
                    rs.getDate("booking_date").toLocalDate()
                );
            }

            response.setAmount(rs.getBigDecimal("amount"));
            response.setStatus(rs.getString("status"));

            if (rs.getTimestamp("created_at") != null) {
                response.setCreatedAt(
                    rs.getTimestamp("created_at").toLocalDateTime()
                );
            }

            return response;
        };
    }
}
