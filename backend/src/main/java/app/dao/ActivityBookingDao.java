
package app.dao;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import app.entity.Booking;

public interface ActivityBookingDao {

    int save(Booking booking);
    int cancelBooking(String bookingId);

    Optional<Booking> findByBookingId(String bookingId);

    List<Booking> findByUserId(String userId);

    List<Map<String, Object>> findByVendorId(String vendorId);
}