package app.entity;

import java.time.LocalDateTime;

public class BookingConfirmation {

    private String bookingId;
    private String bookingStatus;
    private String paymentStatus;
    private LocalDateTime confirmedAt;
    private String message;

    public BookingConfirmation() {
    }

    public BookingConfirmation(
            String bookingId,
            String bookingStatus,
            String paymentStatus,
            LocalDateTime confirmedAt,
            String message) {
        this.bookingId = bookingId;
        this.bookingStatus = bookingStatus;
        this.paymentStatus = paymentStatus;
        this.confirmedAt = confirmedAt;
        this.message = message;
    }

    public String getBookingId() {
        return bookingId;
    }

    public void setBookingId(String bookingId) {
        this.bookingId = bookingId;
    }

    public String getBookingStatus() {
        return bookingStatus;
    }

    public void setBookingStatus(String bookingStatus) {
        this.bookingStatus = bookingStatus;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public LocalDateTime getConfirmedAt() {
        return confirmedAt;
    }

    public void setConfirmedAt(LocalDateTime confirmedAt) {
        this.confirmedAt = confirmedAt;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}