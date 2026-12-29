package app.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.sql.Date;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import app.dao.PlayBookingDao;
import app.dto.PlayBookingAvailabilityResponse;
class PlayBookingAvailabilityTest {

    @Test
    void returnsOnlySlotDetailsNeededForAvailability() {
        PlayBookingDao bookingDao = mock(PlayBookingDao.class);
        when(bookingDao.findAvailabilityByVendorId("vendor-1"))
                .thenReturn(List.of(Map.of(
                        "bookingDate", Date.valueOf("2027-01-15"),
                        "bookingDetails", "Venue | Court 2 • 1 hr | 06:30 PM - 07:30 PM (1 hr) | UPI"
                )));

        PlayBookingServiceImpl service = new PlayBookingServiceImpl(bookingDao);

        List<PlayBookingAvailabilityResponse> availability =
                service.getBookingAvailabilityByVendorId("vendor-1");

        assertEquals(1, availability.size());
        assertEquals("2027-01-15", availability.get(0).getBookingDate().toString());
        assertEquals("Court 2", availability.get(0).getCourtName());
        assertEquals("06:30 PM - 07:30 PM (1 hr)", availability.get(0).getBookingTime());
    }
}
