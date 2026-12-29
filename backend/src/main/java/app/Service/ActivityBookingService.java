package app.service;

import java.util.List;
import java.util.Map;

import app.dto.ActivityBookingRequest;
import app.dto.ActivityBookingResponse;

public interface ActivityBookingService {

    ActivityBookingResponse createBooking(ActivityBookingRequest request);

    ActivityBookingResponse getBookingById(String bookingId);

    List<ActivityBookingResponse> getBookingsByUserId(String userId);

    List<Map<String, Object>> getBookingsByVendorId(String vendorId);

    void cancelBooking(String bookingId);
}