package app.Service;

import java.util.List;
import app.entity.EventBooking;

public interface EventBookingService {
    List<EventBooking> getByUser(String userId);
    List<EventBooking> getByVendor(String vendorId);
    List<EventBooking> getByEvent(String eventId);
    List<EventBooking> getAll();
    List<EventBooking> getByStatus(String status);
    EventBooking getById(String bookingId);
    EventBooking create(EventBooking booking);
    String cancel(String bookingId);
}
