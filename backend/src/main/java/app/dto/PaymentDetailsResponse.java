package app.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class PaymentDetailsResponse {

    private String paymentId;
    private String bookingId;
    private String razorpayOrderId;
    private String razorpayPaymentId;
    private BigDecimal amount;
    private String currency;
    private String paymentStatus;
    private String paymentType;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}