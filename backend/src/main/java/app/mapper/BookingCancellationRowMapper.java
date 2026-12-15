package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.BookingCancellation;

@Component
public class BookingCancellationRowMapper
        implements RowMapper<BookingCancellation> {

    @Override
    public BookingCancellation mapRow(
            ResultSet rs, int rowNum) throws SQLException {

        BookingCancellation cancellation =
                new BookingCancellation();

        cancellation.setCancellationId(
                rs.getString("cancellation_id"));

        cancellation.setBookingId(
                rs.getString("booking_id"));

        cancellation.setUserId(
                rs.getString("user_id"));

        cancellation.setCancellationReason(
                rs.getString("cancellation_reason"));

        cancellation.setCancellationStatus(
                rs.getString("cancellation_status"));

        cancellation.setRefundAmount(
                rs.getBigDecimal("refund_amount"));

        cancellation.setRefundId(
                rs.getString("refund_id"));

        cancellation.setReviewedBy(
                rs.getString("reviewed_by"));

        cancellation.setReviewedAt(
                rs.getTimestamp("reviewed_at") != null
                        ? rs.getTimestamp("reviewed_at").toLocalDateTime()
                        : null);

        cancellation.setRejectionReason(
                rs.getString("rejection_reason"));

        cancellation.setCreatedAt(
                rs.getTimestamp("created_at") != null
                        ? rs.getTimestamp("created_at").toLocalDateTime()
                        : null);

        cancellation.setUpdatedAt(
                rs.getTimestamp("updated_at") != null
                        ? rs.getTimestamp("updated_at").toLocalDateTime()
                        : null);

        return cancellation;
    }
}