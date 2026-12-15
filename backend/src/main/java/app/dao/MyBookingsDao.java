package app.dao;

import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface MyBookingsDao {

    List<Map<String, Object>> findBookingsByUserId(String userId);

    Optional<Map<String, Object>> findBookingByUserIdAndBookingId(
            String userId, String bookingId);
}