

package app.dao;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import app.entity.AvailableTable;
import app.entity.Booking;
import app.entity.BookingTableAllocation;
import app.entity.Category;
import app.entity.Event;
import app.entity.Offer;
import app.entity.RestaurantDetails;
import app.entity.RestaurantTable;
import app.entity.Review;
import app.entity.TimeSlot;
import app.entity.User;

public interface UserDiningDao {

   
    // BOOKING METHODS
    

    int saveBooking(Booking booking);

    int saveTableBooking(BookingTableAllocation bookingTable);

    String getLatestBookingId();

    String getLatestTableAllocationId();

    Booking getBooking(String bookingId);

    
    // TIME SLOT METHODS
   
    TimeSlot getActiveSlot(String slotId, String vendorId);

    List<TimeSlot> getActiveSlots(String vendorId);

    TimeSlot getSlotForBooking(String slotId, String vendorId);


    
    // TABLE AVAILABILITY METHODS
    

    List<AvailableTable> getAvailableTables(
            String vendorId,
            String bookingDate,
            String slotId
    );

    List<AvailableTable> getAvailableTablesByZone(
            String vendorId,
            String bookingDate,
            String slotId,
            String zoneName
    );


  
    // TABLE LOCKING METHODS
   

    List<RestaurantTable> getTablesForUpdate(String vendorId);

    List<RestaurantTable> getTablesForUpdateByZone(
            String vendorId,
            String zoneName
    );


    
    // BOOKING STATUS METHODS
   

    void updateBookingStatus(
            String bookingId,
            String status,
            String updatedBy,
            LocalDateTime updatedAt
    );

    void updateTableBookingStatus(
            String bookingId,
            String status
    );

    void releaseBookingTables(String bookingId);

    void cancelBooking(String bookingId, String userId);


   
    // EVENT METHODS
    
    Event getEventForBooking(String eventId);

    Event getDiningEvent(String eventId);


    
    // CATEGORY METHODS
   

    List<Category> getCategories(String categoryName);


   
    // OFFER METHODS
    

    List<Offer> getOffers(String eventId);


    
    // REVIEW METHODS
   

    List<Review> getReviews(String eventId);


   
    // RESTAURANT DETAILS
  
    RestaurantDetails getRestaurantDetailsByVendorId(String vendorId);


    
    // STORE AND DINING VALIDATION
   
   

    boolean isRegisteredDiningEvent(Event event);

    String getDiningRestaurantType(String vendorId);

    List<String> getSeatingZonesByVendor(String vendorId);

    List<AvailableTable> getVendorTables(String vendorId);

    List<Map<String, Object>> getDiningHoursByEventId(String eventId);

    List<Map<String, Object>> getDiningBookingsByVendor(String vendorId);


    
    // USER METHODS
    
    User getUser(String userId);

    User getActiveUserByEmail(String email);

    User getOrCreateActiveUserByEmail(String email);

}


