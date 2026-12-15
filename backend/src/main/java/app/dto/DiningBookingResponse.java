package app.dto;

import java.math.BigDecimal;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class DiningBookingResponse {

    private String bookingId;
    private String userId;
    private String Id;
    private String eventName;
    private String eventLocation;
    private String bookingDate;
    private String slotId;
    private String slotStartTime;
    private String slotEndTime;
    private String tableId;
    private String tableNumber;
    private int numberOfGuests;
    private BigDecimal totalAmount;
    private String bookingStatus;
}
