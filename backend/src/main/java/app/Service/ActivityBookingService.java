package app.service;

import java.util.List;

import app.dto.ActivityBookingRequest;
import app.dto.ActivityBookingResponse;

public interface ActivityBookingService {

    ActivityBookingResponse createBooking(ActivityBookingRequest request);

    ActivityBookingResponse getBookingById(String bookingId);

    List<ActivityBookingResponse> getBookingsByUserId(String userId);

    void cancelBooking(String bookingId);
}