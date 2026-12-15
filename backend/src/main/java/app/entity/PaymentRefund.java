
package app.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Data
@Entity
@Table(name = "payment_refund")
public class PaymentRefund {

    @Id
    @Column(name = "refund_id")
    private String refundId;

    @Column(name = "payment_id")
    private String paymentId;

    @Column(name = "razorpay_refund_id")
    private String razorpayRefundId;

    @Column(name = "refund_amount")
    private BigDecimal refundAmount;

    @Column(name = "currency")
    private String currency;

    @Column(name = "refund_status")
    private String refundStatus;

    @Column(name = "refund_reason")
    private String refundReason;

    @Column(name = "created_by")
    private String createdBy;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
