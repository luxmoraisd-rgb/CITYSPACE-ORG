package app.dao;

import java.util.Map;
import java.util.Optional;

public interface BookingConfirmationDao {

    Optional<Map<String, Object>> findBookingById(String bookingId);

    Optional<Map<String, Object>> findPaymentByBookingId(String bookingId);

    boolean updateBookingStatus(String bookingId, String status);
}