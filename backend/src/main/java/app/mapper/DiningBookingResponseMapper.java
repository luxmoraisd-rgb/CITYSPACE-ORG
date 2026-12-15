
package app.mapper;

import org.springframework.stereotype.Component;

import app.dto.DiningBookingResponse;
import app.entity.AvailableTable;
import app.entity.Booking;
import app.entity.Event;
import app.entity.TimeSlot;

@Component
public class DiningBookingResponseMapper {

    public DiningBookingResponse map(
            Booking booking,
            TimeSlot slot,
            Event event) {
        return map(booking, slot, event, null);
    }

    public DiningBookingResponse map(
            Booking booking,
            TimeSlot slot,
            Event event,
            AvailableTable allocatedTable) {

        DiningBookingResponse response = new DiningBookingResponse();

        response.setBookingId(booking.getBookingId());
        response.setUserId(booking.getUserId());
        response.setId(event.getId());
        response.setEventName(event.getEventName());
        response.setEventLocation(event.getEventLocation());
        response.setBookingDate(booking.getBookingDate());
        response.setSlotId(booking.getSlotId());
        response.setSlotStartTime(slot.getSlotStartTime());
        response.setSlotEndTime(slot.getSlotEndTime());
        if (allocatedTable != null) {
            response.setTableId(allocatedTable.getTableId());
            response.setTableNumber(allocatedTable.getTableNumber());
        }
        response.setNumberOfGuests(booking.getNumberOfGuests());
        response.setTotalAmount(booking.getTotalAmount());
        response.setBookingStatus(booking.getBookingStatus());

        return response;
    }
}
