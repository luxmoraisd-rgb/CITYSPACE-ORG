package app.service;

import app.dto.CategoryPageResponse;
import app.dto.DiningAvailabilityResponse;
import app.dto.DiningBookingRequest;
import app.dto.DiningBookingResponse;
import app.dto.DiningEventResponse;
import java.util.List;
import java.util.Map;


public interface UserDiningService {
	
	 CategoryPageResponse getCategoryEvents(
	            String categoryName,
	            String subCategoryName,
	            String userId,
	            Double latitude,
	            Double longitude,
	            String location,
	            double radius);
	    
	 public DiningEventResponse getDiningEvent(String eventName);
	    
	 DiningBookingResponse bookingDining(String userId, String eventId, DiningBookingRequest request);
	
	 DiningAvailabilityResponse getDiningAvailability(
		        String eventId,
		        String bookingDate,
		        String zoneName,
		        int numberOfGuests);

	 DiningAvailabilityResponse getDiningAvailability(
		        String eventId,
		        String bookingDate,
		        String zoneName,
		        int numberOfGuests,
		        String slotId);
	 
	 DiningBookingResponse cancelDiningBooking(
		        String bookingId,
		        String userId);

	 List<Map<String, Object>> getDiningHoursByEventId(String eventId);
}
