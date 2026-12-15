package app.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class CancellationResponse {

    private String cancellationId;
    private String bookingId;
    private String userId;
    private String cancellationReason;
    private String cancellationStatus;
    private BigDecimal refundAmount;
    private LocalDateTime requestedAt;
    private String message;
}