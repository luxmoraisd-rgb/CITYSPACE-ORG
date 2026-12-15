package app.dto;

import lombok.Data;

@Data
public class CancellationRequest {

    private String bookingId;
    private String userId;
    private String cancellationReason;
}