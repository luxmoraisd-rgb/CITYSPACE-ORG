package app.Service;

import java.util.Map;

public interface BookingConfirmationService {

    Map<String, Object> confirmBooking(String bookingId);
}