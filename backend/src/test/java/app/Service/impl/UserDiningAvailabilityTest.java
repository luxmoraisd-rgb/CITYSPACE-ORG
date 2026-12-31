package app.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import app.dao.UserDiningDao;
import app.dto.DiningAvailabilityResponse;
import app.entity.AvailableTable;
import app.entity.Event;
import app.entity.TimeSlot;
import app.util.DiningBookingValidator;

class UserDiningAvailabilityTest {

    private UserDiningDao userDao;
    private UserDiningServiceImpl service;

    @BeforeEach
    void setUp() {
        userDao = mock(UserDiningDao.class);
        service = new UserDiningServiceImpl();
        ReflectionTestUtils.setField(service, "userDao", userDao);
        ReflectionTestUtils.setField(service, "diningBookingValidator", new DiningBookingValidator());
    }

    @Test
    void skipsActiveSlotsForOtherDatesAndReturnsRequestedDateAvailability() {
        String eventId = "DINING-1";
        String vendorId = "VENDOR-1";
        String bookingDate = "2099-12-15";

        Event event = new Event();
        event.setId(eventId);
        event.setVendorId(vendorId);
        when(userDao.getDiningEvent(eventId)).thenReturn(event);
        when(userDao.isRegisteredDiningEvent(event)).thenReturn(true);

        TimeSlot otherDate = new TimeSlot();
        otherDate.setSlotId("SLOT-OTHER-DATE");
        otherDate.setSlotDate("2099-12-14");
        otherDate.setSlotStartTime("5:00 PM");
        otherDate.setSlotEndTime("6:00 PM");
        otherDate.setStatus("ACTIVE");

        TimeSlot requestedDate = new TimeSlot();
        requestedDate.setSlotId("SLOT-REQUESTED-DATE");
        requestedDate.setSlotDate(bookingDate);
        requestedDate.setSlotStartTime("6:00 PM");
        requestedDate.setSlotEndTime("7:00 PM");
        requestedDate.setStatus("ACTIVE");
        when(userDao.getActiveSlots(vendorId)).thenReturn(List.of(otherDate, requestedDate));

        AvailableTable table = new AvailableTable();
        table.setTableId("TABLE-1");
        table.setCapacity(2);
        when(userDao.getAvailableTables(vendorId, bookingDate, requestedDate.getSlotId()))
                .thenReturn(List.of(table));
        when(userDao.getSeatingZonesByVendor(vendorId)).thenReturn(List.of("Dining"));

        DiningAvailabilityResponse response = service.getDiningAvailability(
                eventId,
                bookingDate,
                null,
                2,
                null
        );

        assertEquals(1, response.getTimeSlots().size());
        assertEquals(requestedDate.getSlotId(), response.getTimeSlots().get(0).getSlotId());
        assertEquals(1, response.getTimeSlots().get(0).getAvailableTables());
        verify(userDao).getAvailableTables(vendorId, bookingDate, requestedDate.getSlotId());
    }
}
