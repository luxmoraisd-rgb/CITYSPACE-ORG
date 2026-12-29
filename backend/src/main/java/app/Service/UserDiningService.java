package app.service;

import java.util.List;
import java.util.Map;

import app.dto.CategoryPageResponse;
import app.dto.DiningAvailabilityResponse;
import app.dto.DiningBookingRequest;
import app.dto.DiningBookingResponse;
import app.dto.DiningEventResponse;

public interface UserDiningService {

    // Category Events
    CategoryPageResponse getCategoryEvents(
            String categoryName,
            String subCategoryName,
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius
    );


   

    // Dining Booking
    DiningBookingResponse bookingDining(
            String userId,
            String eventId,
            DiningBookingRequest request
    );

    // Cancel Dining Booking
    DiningBookingResponse cancelDiningBooking(
            String bookingId,
            String userId
    );

    // Dining Availability
    DiningAvailabilityResponse getDiningAvailability(
            String eventId,
            String bookingDate,
            String zoneName,
            int numberOfGuests,
            String slotId
    );
   List<Map<String, Object>> getDiningHoursByEventId(String eventId);

   DiningEventResponse getDiningEvent(String eventId);

   List<Map<String, Object>> getDiningBookingsByVendor(String vendorId);
}

