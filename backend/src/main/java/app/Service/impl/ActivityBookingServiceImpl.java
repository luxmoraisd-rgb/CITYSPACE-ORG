
package app.service.impl;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.dao.ActivityBookingDao;
import app.dto.ActivityBookingRequest;
import app.dto.ActivityBookingResponse;
import app.entity.Booking;
import app.mapper.ActivityBookingMapper;
import app.service.ActivityBookingService;

@Service
public class ActivityBookingServiceImpl implements ActivityBookingService {

    private final ActivityBookingDao bookingDao;

    public ActivityBookingServiceImpl(ActivityBookingDao bookingDao) {
        this.bookingDao = bookingDao;
    }

    @Override
    @Transactional
    public ActivityBookingResponse createBooking(ActivityBookingRequest request) {

        validateRequest(request);

        Booking booking = ActivityBookingMapper.toEntity(request);

        booking.setBookingId(
            "ACTBK-" + UUID.randomUUID()
                .toString()
                .substring(0, 8)
                .toUpperCase()
        );

        booking.setBookingStatus("PENDING");
        booking.setCreatedBy(request.getUserId());

        int result = bookingDao.save(booking);

        if (result <= 0) {
            throw new IllegalStateException(
                "Activity booking could not be created"
            );
        }

        return bookingDao.findByBookingId(booking.getBookingId())
            .map(ActivityBookingMapper::toResponse)
            .orElseThrow(() -> new IllegalStateException(
                "Booking created but could not be retrieved"
            ));
    }

    @Override
    public ActivityBookingResponse getBookingById(String bookingId) {

        return bookingDao.findByBookingId(bookingId)
            .map(ActivityBookingMapper::toResponse)
            .orElseThrow(() -> new IllegalArgumentException(
                "Booking not found: " + bookingId
            ));
    }

    @Override
    public List<ActivityBookingResponse> getBookingsByUserId(String userId) {

        return bookingDao.findByUserId(userId)
            .stream()
            .map(ActivityBookingMapper::toResponse)
            .toList();
    }

    @Override
    @Transactional
    public void cancelBooking(String bookingId) {

        if (isBlank(bookingId)) {
            throw new IllegalArgumentException(
                "Booking ID is required"
            );
        }

        int result = bookingDao.cancelBooking(bookingId);

        if (result <= 0) {

            throw new IllegalArgumentException(
                "Booking not found or cannot be cancelled. " +
                "Only PENDING bookings can be cancelled."
            );
        }
    }

    private void validateRequest(ActivityBookingRequest request) {

        if (request == null) {
            throw new IllegalArgumentException("Booking request is required");
        }

        if (isBlank(request.getUserId())) {
            throw new IllegalArgumentException("User ID is required");
        }

        if (isBlank(request.getActivityId())) {
            throw new IllegalArgumentException("Activity ID is required");
        }

        if (isBlank(request.getVendorId())) {
            throw new IllegalArgumentException("Vendor ID is required");
        }

        if (isBlank(request.getBookingDate())) {
            throw new IllegalArgumentException("Booking date is required");
        }

        if (isBlank(request.getSlotId())) {
            throw new IllegalArgumentException("Slot ID is required");
        }

        if (request.getNumberOfGuests() < 1) {

            throw new IllegalArgumentException(
                "Number of tickets must be at least 1"
            );
        }

        if (isBlank(request.getAttendeeName())) {
            throw new IllegalArgumentException("Attendee name is required");
        }

        if (isBlank(request.getAttendeeEmail()) ||
            !request.getAttendeeEmail().matches(
                "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$"
            )) {

            throw new IllegalArgumentException(
                "Valid attendee email is required"
            );
        }

        if (isBlank(request.getAttendeePhone()) ||
            !request.getAttendeePhone().matches("^[0-9]{10,15}$")) {

            throw new IllegalArgumentException(
                "Valid attendee phone is required"
            );
        }

        if (isBlank(request.getPaymentMethod())) {
            throw new IllegalArgumentException("Payment method is required");
        }

        String paymentMethod =
            request.getPaymentMethod().trim().toUpperCase();

        if (!List.of("RAZORPAY", "PAY_AT_VENUE")
                .contains(paymentMethod)) {

            throw new IllegalArgumentException("Invalid payment method");
        }

        BigDecimal amount = request.getTotalAmount();

        if (amount == null ||
            amount.compareTo(BigDecimal.ZERO) < 0) {

            throw new IllegalArgumentException(
                "Valid booking amount is required"
            );
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
