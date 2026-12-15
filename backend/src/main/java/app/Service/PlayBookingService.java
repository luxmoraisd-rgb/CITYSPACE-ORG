
package app.service;

import java.util.List;

import app.dto.PlayBookingRequest;
import app.dto.PlayBookingResponse;

public interface PlayBookingService {

    PlayBookingResponse createBooking(PlayBookingRequest request);

    PlayBookingResponse getBookingById(String bookingId);

    List<PlayBookingResponse> getBookingsByUserId(String userId);

    PlayBookingResponse cancelBooking(String bookingId);
}
