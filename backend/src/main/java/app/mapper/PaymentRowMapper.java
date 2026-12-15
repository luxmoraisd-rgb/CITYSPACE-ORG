package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.Payment;


@Component
public class PaymentRowMapper implements RowMapper<Payment> {

    @Override
    public Payment mapRow(ResultSet rs, int rowNum) throws SQLException {

        Payment payment = new Payment();

        payment.setPaymentId(rs.getString("payment_id"));
        payment.setBookingId(rs.getString("booking_id"));
        payment.setUserId(rs.getString("user_id"));
        payment.setRazorpayOrderId(rs.getString("razorpay_order_id"));
        payment.setRazorpayPaymentId(rs.getString("razorpay_payment_id"));
        payment.setAmount(rs.getBigDecimal("amount"));
        payment.setCurrency(rs.getString("currency"));
        payment.setPaymentStatus(rs.getString("payment_status"));
        payment.setPaymentType(rs.getString("payment_type"));

        if (rs.getTimestamp("created_at") != null) {
            payment.setCreatedAt(
                    rs.getTimestamp("created_at").toLocalDateTime());
        }

        if (rs.getTimestamp("updated_at") != null) {
            payment.setUpdatedAt(
                    rs.getTimestamp("updated_at").toLocalDateTime());
        }

        return payment;
    }
}