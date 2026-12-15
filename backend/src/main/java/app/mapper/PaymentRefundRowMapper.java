package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.PaymentRefund;

@Component
public class PaymentRefundRowMapper implements RowMapper<PaymentRefund> {

    @Override
    public PaymentRefund mapRow(ResultSet rs, int rowNum)
            throws SQLException {

        PaymentRefund refund = new PaymentRefund();

        refund.setRefundId(rs.getString("refund_id"));
        refund.setPaymentId(rs.getString("payment_id"));
        refund.setRazorpayRefundId(rs.getString("razorpay_refund_id"));
        refund.setRefundAmount(rs.getBigDecimal("refund_amount"));
        refund.setCurrency(rs.getString("currency"));
        refund.setRefundStatus(rs.getString("refund_status"));
        refund.setRefundReason(rs.getString("refund_reason"));
        refund.setCreatedBy(rs.getString("created_by"));
        refund.setCreatedAt(rs.getTimestamp("created_at").toLocalDateTime());

        if (rs.getTimestamp("updated_at") != null) {
            refund.setUpdatedAt(
                    rs.getTimestamp("updated_at").toLocalDateTime());
        }

        return refund;
    }
}