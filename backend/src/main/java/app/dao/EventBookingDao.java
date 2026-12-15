package app.dao;

import java.util.List;
import app.entity.Event;
import app.entity.EventBooking;

public interface EventBookingDao {
    List<EventBooking> getByUser(String userId);
    List<EventBooking> getByVendor(String vendorId);
    EventBooking getById(String bookingId);
    List<EventBooking> getByEvent(String eventId);
    List<EventBooking> getAll();
    List<EventBooking> getByStatus(String status);
    Event findEventById(String eventId);
    boolean existsTicketCategory(String ticketCategoryId, String eventId);
    boolean reserveTicketCategoryCapacity(String ticketCategoryId, String eventId, int tickets);
    void releaseTicketCategoryCapacity(String ticketCategoryId, String eventId, int tickets);
    boolean existsEventSlot(String slotId, String eventId);
    boolean reserveSlotCapacity(String slotId, String eventId, int tickets);
    void releaseSlotCapacity(String slotId, String eventId, int tickets);
    String create(EventBooking booking);
    String cancel(String bookingId);
}
