package app.Service.impl;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.dao.BookingConfirmationDao;
import app.Service.BookingConfirmationService;

@Service
public class BookingConfirmationServiceImpl
        implements BookingConfirmationService {

    private final BookingConfirmationDao confirmationDao;

    public BookingConfirmationServiceImpl(
            BookingConfirmationDao confirmationDao) {
        this.confirmationDao = confirmationDao;
    }

    @Override
    @Transactional
    public Map<String, Object> confirmBooking(String bookingId) {

        if (bookingId == null || bookingId.isBlank()) {
            throw new IllegalArgumentException("Booking ID is required");
        }

        Map<String, Object> booking = confirmationDao
                .findBookingById(bookingId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Booking not found: " + bookingId));

        Map<String, Object> payment = confirmationDao
                .findPaymentByBookingId(bookingId)
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Payment record not found for booking: "
                                        + bookingId));

        Object paymentStatusValue = payment.get("payment_status");

        String paymentStatus = paymentStatusValue == null
                ? ""
                : paymentStatusValue.toString().trim();

        if (!"SUCCESS".equalsIgnoreCase(paymentStatus)) {
            throw new IllegalStateException(
                    "Booking cannot be confirmed. Payment status: "
                            + paymentStatus);
        }

        Object bookingStatusValue = booking.get("booking_status");

        String bookingStatus = bookingStatusValue == null
                ? ""
                : bookingStatusValue.toString().trim();

        if (!"CONFIRMED".equalsIgnoreCase(bookingStatus)) {
            boolean updated = confirmationDao.updateBookingStatus(
                    bookingId, "CONFIRMED");

            if (!updated) {
                throw new IllegalStateException(
                        "Unable to update booking confirmation status");
            }

            booking.put("booking_status", "CONFIRMED");
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Booking confirmation successful");
        response.put("bookingId", bookingId);
        response.put("bookingStatus", "CONFIRMED");
        response.put("paymentStatus", paymentStatus);
        response.put("bookingDetails", booking);
        response.put("paymentDetails", payment);

        return response;
    }
}