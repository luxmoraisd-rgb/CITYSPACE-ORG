
package app.service.impl;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import app.dao.PlayBookingDao;
import app.dto.PlayBookingRequest;
import app.dto.PlayBookingResponse;
import app.service.PlayBookingService;

@Service
public class PlayBookingServiceImpl implements PlayBookingService {

    private final PlayBookingDao playBookingDao;

    private static final Pattern EMAIL_PATTERN =
        Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    public PlayBookingServiceImpl(PlayBookingDao playBookingDao) {
        this.playBookingDao = playBookingDao;
    }

    @Override
    public PlayBookingResponse createBooking(PlayBookingRequest request) {

        if (request == null) {
            throw new IllegalArgumentException("Booking request is required");
        }

        validateRequired(request.getVendorId(), "Vendor ID");
        validateRequired(request.getUserId(), "User ID");
        validateRequired(request.getCustomerName(), "Customer name");
        validateRequired(request.getMobileNumber(), "Mobile number");
        validateRequired(request.getEmail(), "Email");
        validateRequired(request.getState(), "State");

        if (!EMAIL_PATTERN.matcher(request.getEmail().trim()).matches()) {
            throw new IllegalArgumentException("Invalid email address");
        }

        if (!request.getMobileNumber().trim().matches("\\d{10,15}")) {
            throw new IllegalArgumentException("Invalid mobile number");
        }

        if (request.getBookingDate() == null) {
            throw new IllegalArgumentException("Booking date is required");
        }

        if (request.getAmount() == null ||
            request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Amount must be greater than zero");
        }

        String bookingId = "PLAYBK-" +
            UUID.randomUUID().toString()
                .substring(0, 8).toUpperCase();

        int result = playBookingDao.createBooking(bookingId, request);

        if (result <= 0) {
            throw new RuntimeException("Unable to create Play booking");
        }

        return getBookingById(bookingId);
    }

    @Override
    public PlayBookingResponse getBookingById(String bookingId) {

        validateRequired(bookingId, "Booking ID");

        return playBookingDao.findByBookingId(bookingId.trim())
            .orElseThrow(() ->
                new IllegalArgumentException(
                    "Play booking not found: " + bookingId
                )
            );
    }

    @Override
    public List<PlayBookingResponse> getBookingsByUserId(String userId) {

        validateRequired(userId, "User ID");

        return playBookingDao.findByUserId(userId.trim());
    }

    @Override
    public PlayBookingResponse cancelBooking(String bookingId) {

        validateRequired(bookingId, "Booking ID");

        PlayBookingResponse booking = getBookingById(bookingId);

        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            throw new IllegalArgumentException(
                "Booking is already cancelled"
            );
        }

        int result = playBookingDao.cancelBooking(bookingId.trim());

        if (result <= 0) {
            throw new RuntimeException(
                "Unable to cancel Play booking"
            );
        }

        return getBookingById(bookingId);
    }

    private void validateRequired(String value, String fieldName) {

        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException(
                fieldName + " is required"
            );
        }
    }
}
