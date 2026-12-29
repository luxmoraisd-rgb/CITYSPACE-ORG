package app.dto;

import java.time.LocalDate;

public class PlayBookingAvailabilityResponse {

    private LocalDate bookingDate;
    private String courtName;
    private String bookingTime;

    public PlayBookingAvailabilityResponse(
            LocalDate bookingDate,
            String courtName,
            String bookingTime) {
        this.bookingDate = bookingDate;
        this.courtName = courtName;
        this.bookingTime = bookingTime;
    }

    public LocalDate getBookingDate() { return bookingDate; }
    public String getCourtName() { return courtName; }
    public String getBookingTime() { return bookingTime; }
}
