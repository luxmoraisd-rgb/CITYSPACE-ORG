package app;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import app.dao.ActivityBookingDao;
import app.dto.ActivityBookingRequest;
import app.entity.Booking;
import app.service.impl.ActivityBookingServiceImpl;

class ActivityBookingServiceCapacityTest {

    @Test
    void acceptsMoreThanTenTicketsWhenInventoryAllowsIt() {
        ActivityBookingDao bookingDao = mock(ActivityBookingDao.class);
        when(bookingDao.save(any(Booking.class))).thenReturn(1);
        when(bookingDao.findByBookingId(anyString()))
                .thenReturn(Optional.of(new Booking()));

        ActivityBookingRequest request = new ActivityBookingRequest();
        request.setUserId("user-1");
        request.setActivityId("activity-1");
        request.setVendorId("vendor-1");
        request.setBookingDate("2026-12-07");
        request.setSlotId("slot-1");
        request.setNumberOfGuests(15);
        request.setAttendeeName("Test Guest");
        request.setAttendeeEmail("guest@example.com");
        request.setAttendeePhone("1234567890");
        request.setPaymentMethod("PAY_AT_VENUE");
        request.setTotalAmount(BigDecimal.valueOf(1500));

        ActivityBookingServiceImpl service =
                new ActivityBookingServiceImpl(bookingDao);

        assertDoesNotThrow(() -> service.createBooking(request));

        ArgumentCaptor<Booking> bookingCaptor =
                ArgumentCaptor.forClass(Booking.class);
        verify(bookingDao).save(bookingCaptor.capture());
        org.junit.jupiter.api.Assertions.assertEquals(
                15,
                bookingCaptor.getValue().getNumberOfGuests());
    }
}
