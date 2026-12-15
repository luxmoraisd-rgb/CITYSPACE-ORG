package app.Service;

import java.util.List;
import java.util.Map;

public interface MyBookingsService {

    List<Map<String, Object>> getBookingsByUserId(String userId);

    Map<String, Object> getBookingByUserIdAndBookingId(
            String userId, String bookingId);
}