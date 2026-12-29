
package app.service;

import java.util.List;
import java.util.Map;

import app.dto.PlayBookingRequest;
import app.dto.PlayBookingResponse;
import app.dto.PlayBookingAvailabilityResponse;

public interface PlayBookingService {

    PlayBookingResponse createBooking(PlayBookingRequest request);

    PlayBookingResponse getBookingById(String bookingId);

    List<PlayBookingResponse> getBookingsByUserId(String userId);

    List<Map<String, Object>> getBookingsByVendorId(String vendorId);

    List<PlayBookingAvailabilityResponse> getBookingAvailabilityByVendorId(String vendorId);

    PlayBookingResponse cancelBooking(String bookingId);
}
