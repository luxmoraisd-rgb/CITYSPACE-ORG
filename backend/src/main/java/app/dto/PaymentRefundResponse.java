
package app.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class PaymentRefundResponse {

    private String refundId;
    private String paymentId;
    private String razorpayRefundId;
    private BigDecimal refundAmount;
    private String currency;
    private String refundStatus;
    private String refundReason;
    private String createdBy;
    private LocalDateTime createdAt;
}
