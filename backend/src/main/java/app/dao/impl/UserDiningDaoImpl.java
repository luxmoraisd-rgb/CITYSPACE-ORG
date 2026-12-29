
package app.dao.impl;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.UserDiningDao;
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
import app.mapper.AvailableTableRowMapper;
import app.mapper.BookingRowMapper;
import app.mapper.CategoryRowMapper;
import app.mapper.EventRowMapper;
import app.mapper.OfferRowMapper;
import app.mapper.RestaurantDetailsRowMapper;
import app.mapper.RestaurantRowMapper;
import app.mapper.ReviewRowMapper;
import app.mapper.TimeSlotRowMapper;
import app.mapper.UserRowMapper;

@Repository
public class UserDiningDaoImpl implements UserDiningDao {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private AvailableTableRowMapper availableTableRowMapper;

    @Autowired
    private RestaurantRowMapper restaurantRowMapper;

    @Autowired
    private BookingRowMapper bookingRowMapper;

    @Autowired
    private EventRowMapper eventRowMapper;

    @Autowired
    private CategoryRowMapper categoryRowMapper;

    @Autowired
    private UserRowMapper userRowMapper;

    @Autowired
    private OfferRowMapper offerRowMapper;

    @Autowired
    private ReviewRowMapper reviewRowMapper;

    @Autowired
    private RestaurantDetailsRowMapper restaurantDetailsRowMapper;

    @Autowired
    private TimeSlotRowMapper timeSlotRowMapper;


   

    @Value("${event.bookingDining}")
    private String bookingDiningQuery;

    @Value("${event.tableBooking}")
    private String tableBookingQuery;

    @Value("${event.getTimeSlot}")
    private String getTimeSlotQuery;

    @Value("${event.getActiveSlots}")
    private String getActiveSlotsQuery;

    @Value("${event.getAvailableTables}")
    private String getAvailableTablesQuery;

    @Value("${event.getAvailableTablesByZone}")
    private String getAvailableTablesByZoneQuery;

    @Value("${event.getTablesForUpdate}")
    private String getTablesForUpdateQuery;

    @Value("${event.getTablesForUpdateByZone}")
    private String getTablesForUpdateByZoneQuery;

    @Value("${event.updateBookingStatus}")
    private String updateBookingStatusQuery;

    @Value("${event.updateTableBookingStatus}")
    private String updateTableBookingStatusQuery;

    @Value("${booking.getById}")
    private String getBookingByIdQuery;

    @Value("${booking.getLatestId}")
    private String getLatestBookingIdQuery;

    @Value("${booking.getLatestTableAllocationId}")
    private String getLatestTableAllocationIdQuery;

    @Value("${event.releaseBookingTables}")
    private String releaseBookingTablesQuery;

    @Value("${event.getDiningevent}")
    private String getDiningEventQuery;

    @Value("${user.getUserById}")
    private String getUserByIdQuery;

    @Value("${category.getCategories}")
    private String getCategoriesQuery;

    @Value("${event.getOffers}")
    private String getOffersQuery;

    @Value("${event.getReviews}")
    private String getReviewsQuery;

    @Value("${event.getRestaurantDetailsByVendorId}")
    private String getRestaurantDetailsQuery;

    @Value("${booking.getEventForBooking}")
    private String getEventForBookingQuery;

    @Value("${booking.getSlotForBooking}")
    private String getSlotForBookingQuery;

    @Value("${dining.isRegisteredDiningEvent}")
    private String isRegisteredDiningEventQuery;

    @Value("${dining.getRestaurantDetails}")
    private String getDiningRestaurantDetailsQuery;

    @Value("${dining.getBookingsByVendor}")
    private String getDiningBookingsByVendorQuery;

    @Value("${dining.getSeatingZones}")
    private String getSeatingZonesQuery;

    @Value("${dining.getVendorTables}")
    private String getVendorTablesQuery;

    @Value("${dining.getVendorIdByEvent}")
    private String getVendorIdByEventQuery;

    @Value("${dining.getDiningHours}")
    private String getDiningHoursQuery;

    @Value("${user.getActiveUserByEmail}")
    private String getActiveUserByEmailQuery;

    @Value("${user.getActiveUserAuthIdByEmail}")
    private String getActiveUserAuthIdByEmailQuery;

    @Value("${user.getByEmail}")
    private String getUserByEmailQuery;

    @Value("${user.create}")
    private String createUserQuery;


    // =====================================================
    // BOOKING METHODS
    // =====================================================

    @Override
    public int saveBooking(Booking booking) {

        return jdbcTemplate.update(
                bookingDiningQuery,
                booking.getBookingId(),
                booking.getUserId(),
                booking.getId(),
                booking.getVendorId(),
                booking.getBookingDate(),
                booking.getSlotId(),
                booking.getNumberOfGuests(),
                booking.getTotalAmount(),  // Added total amount
                booking.getAttendeeName(),
                booking.getAttendeeEmail(),
                booking.getAttendeePhone(),
                booking.getPaymentMethod(),
                booking.getBookingStatus(),
                booking.getCreatedAt(),
                booking.getCreatedBy(),
                booking.getUpdatedAt(),
                booking.getUpdatedBy()
        );
    }

    @Override
    public int saveTableBooking(BookingTableAllocation bookingTable) {

        return jdbcTemplate.update(
                tableBookingQuery,
                bookingTable.getBookingTableAllocationId(),
                bookingTable.getBookingId(),
                bookingTable.getTableId(),
                bookingTable.getSlotId(),
                bookingTable.getBookingDate(),
                bookingTable.getNumberOfGuests(),
                bookingTable.getBookingStatus()
        );
    }

    @Override
    public String getLatestBookingId() {

        List<String> ids = jdbcTemplate.query(
                getLatestBookingIdQuery,
                (rs, rowNum) -> rs.getString("booking_id")
        );

        return ids.isEmpty() ? null : ids.get(0);
    }

    @Override
    public String getLatestTableAllocationId() {

        List<String> ids = jdbcTemplate.query(
                getLatestTableAllocationIdQuery,
                (rs, rowNum) ->
                        rs.getString("booking_table_allocation_id")
        );

        return ids.isEmpty() ? null : ids.get(0);
    }

    @Override
    public Booking getBooking(String bookingId) {

        List<Booking> bookings = jdbcTemplate.query(
                getBookingByIdQuery,
                bookingRowMapper,
                bookingId
        );

        return bookings.isEmpty() ? null : bookings.get(0);
    }


    // =====================================================
    // TIME SLOT METHODS
    // =====================================================

    @Override
    public TimeSlot getActiveSlot(String slotId, String vendorId) {

        String baseSlotId = slotId;

        if (slotId != null && slotId.contains("_")) {
            baseSlotId = slotId.substring(0, slotId.indexOf("_"));
        }

        List<TimeSlot> slots = jdbcTemplate.query(
                getTimeSlotQuery,
                timeSlotRowMapper,
                baseSlotId,
                vendorId
        );

        if (slots.isEmpty()) {
            return null;
        }

        TimeSlot slot = slots.get(0);

        if (slotId != null && slotId.contains("_")) {
            slot.setSlotStartTime(
                    slotId.substring(slotId.indexOf("_") + 1)
            );
        }

        return slot;
    }

    @Override
    public List<TimeSlot> getActiveSlots(String vendorId) {

        return jdbcTemplate.query(
                getActiveSlotsQuery,
                timeSlotRowMapper,
                vendorId
        );
    }

    @Override
    public TimeSlot getSlotForBooking(String slotId, String vendorId) {

        String baseSlotId = slotId;

        if (slotId != null && slotId.contains("_")) {
            baseSlotId = slotId.substring(0, slotId.indexOf("_"));
        }

        List<TimeSlot> slots = jdbcTemplate.query(
                getSlotForBookingQuery,
                timeSlotRowMapper,
                baseSlotId,
                vendorId
        );

        return slots.isEmpty() ? null : slots.get(0);
    }


    // =====================================================
    // TABLE AVAILABILITY METHODS
    // =====================================================

    @Override
    public List<AvailableTable> getAvailableTables(
            String vendorId,
            String bookingDate,
            String slotId) {

        return jdbcTemplate.query(
                getAvailableTablesQuery,
                availableTableRowMapper,
                vendorId,
                bookingDate,
                slotId
        );
    }

    @Override
    public List<AvailableTable> getAvailableTablesByZone(
            String vendorId,
            String bookingDate,
            String slotId,
            String zoneName) {

        return jdbcTemplate.query(
                getAvailableTablesByZoneQuery,
                availableTableRowMapper,
                vendorId,
                zoneName,
                bookingDate,
                slotId
        );
    }


    // =====================================================
    // TABLE LOCKING METHODS
    // =====================================================

    @Override
    public List<RestaurantTable> getTablesForUpdate(String vendorId) {

        return jdbcTemplate.query(
                getTablesForUpdateQuery,
                restaurantRowMapper,
                vendorId
        );
    }

    @Override
    public List<RestaurantTable> getTablesForUpdateByZone(
            String vendorId,
            String zoneName) {

        return jdbcTemplate.query(
                getTablesForUpdateByZoneQuery,
                restaurantRowMapper,
                vendorId,
                zoneName
        );
    }


    // =====================================================
    // BOOKING STATUS METHODS
    // =====================================================

    @Override
    public void updateBookingStatus(
            String bookingId,
            String status,
            String updatedBy,
            LocalDateTime updatedAt) {

        jdbcTemplate.update(
                updateBookingStatusQuery,
                status,
                updatedAt,
                updatedBy,
                bookingId
        );
    }

    @Override
    public void updateTableBookingStatus(
            String bookingId,
            String status) {

        jdbcTemplate.update(
                updateTableBookingStatusQuery,
                status,
                bookingId
        );
    }

    @Override
    public void releaseBookingTables(String bookingId) {

        jdbcTemplate.update(
                releaseBookingTablesQuery,
                bookingId
        );
    }

    @Override
    public void cancelBooking(String bookingId, String userId) {

        updateBookingStatus(
                bookingId,
                "CANCELLED",
                userId,
                LocalDateTime.now()
        );

        releaseBookingTables(bookingId);
    }


    // =====================================================
    // DINING EVENT METHODS
    // =====================================================

    @Override
    public Event getEventForBooking(String eventId) {

        List<Event> events = jdbcTemplate.query(
                getEventForBookingQuery,
                eventRowMapper,
                eventId
        );

        return events.isEmpty() ? null : events.get(0);
    }

    @Override
    public Event getDiningEvent(String eventId) {

        List<Event> events = jdbcTemplate.query(
                getDiningEventQuery,
                eventRowMapper,
                eventId
        );

        return events.isEmpty() ? null : events.get(0);
    }


   
    // CATEGORY METHODS
   
    @Override
    public List<Category> getCategories(String categoryName) {

        return jdbcTemplate.query(
                getCategoriesQuery,
                categoryRowMapper,
                categoryName
        );
    }


    
    // OFFER METHODS
    

    @Override
    public List<Offer> getOffers(String eventId) {

        return jdbcTemplate.query(
                getOffersQuery,
                offerRowMapper,
                eventId
        );
    }


    
    // REVIEW METHODS
   

    @Override
    public List<Review> getReviews(String eventId) {

        return jdbcTemplate.query(
                getReviewsQuery,
                reviewRowMapper,
                eventId
        );
    }


   
    // RESTAURANT DETAILS
  
    @Override
    public RestaurantDetails getRestaurantDetailsByVendorId(String vendorId) {

        List<RestaurantDetails> details = jdbcTemplate.query(
                getRestaurantDetailsQuery,
                restaurantDetailsRowMapper,
                vendorId
        );

        return details.isEmpty() ? null : details.get(0);
    }


   
    // DINING VALIDATION
    

    @Override
    public boolean isRegisteredDiningEvent(Event event) {

        if (event == null || event.getId() == null) {
            return false;
        }

        Integer count = jdbcTemplate.queryForObject(
                isRegisteredDiningEventQuery,
                Integer.class,
                event.getId()
        );

        return count != null && count > 0;
    }

    @Override
    public String getDiningRestaurantType(String vendorId) {

        if (vendorId == null || vendorId.isBlank()) {
            return "";
        }

        List<String> types = jdbcTemplate.queryForList(
                getDiningRestaurantDetailsQuery,
                String.class,
                vendorId
        );

        return types.isEmpty() || types.get(0) == null
                ? ""
                : types.get(0).trim();
    }

    @Override
    public List<String> getSeatingZonesByVendor(String vendorId) {

        if (vendorId == null || vendorId.isBlank()) {
            return List.of();
        }

        return jdbcTemplate.query(
                getSeatingZonesQuery,
                (rs, rowNum) -> rs.getString("zone_name"),
                vendorId
        );
    }

    @Override
    public List<AvailableTable> getVendorTables(String vendorId) {

        if (vendorId == null || vendorId.isBlank()) {
            return List.of();
        }

        return jdbcTemplate.query(
                getVendorTablesQuery,
                availableTableRowMapper,
                vendorId
        );
    }

    @Override
    public List<Map<String, Object>> getDiningHoursByEventId(String eventId) {

        if (eventId == null || eventId.isBlank()) {
            return List.of();
        }

        List<String> vendorIds = jdbcTemplate.queryForList(
                getVendorIdByEventQuery,
                String.class,
                eventId
        );

        String vendorId = vendorIds.isEmpty()
                ? null
                : vendorIds.get(0);

        if ((vendorId == null || vendorId.isBlank())
                && eventId.startsWith("DIN_")) {
            vendorId = eventId.substring(4);
        }

        if (vendorId == null || vendorId.isBlank()) {
            return List.of();
        }

        return jdbcTemplate.queryForList(
                getDiningHoursQuery,
                vendorId
        );
    }

    @Override
    public List<Map<String, Object>> getDiningBookingsByVendor(String vendorId) {
        if (vendorId == null || vendorId.isBlank()) {
            return List.of();
        }

        return jdbcTemplate.queryForList(
                getDiningBookingsByVendorQuery,
                vendorId.trim()
        );
    }


    // =====================================================
    // USER METHODS
    // =====================================================

    @Override
    public User getUser(String userId) {

        List<User> users = jdbcTemplate.query(
                getUserByIdQuery,
                userRowMapper,
                userId
        );

        return users.isEmpty() ? null : users.get(0);
    }

    @Override
    public User getActiveUserByEmail(String email) {

        if (email == null || email.isBlank()) {
            return null;
        }

        List<User> users = jdbcTemplate.query(
                getActiveUserByEmailQuery,
                userRowMapper,
                email.trim()
        );

        return users.isEmpty() ? null : users.get(0);
    }

    @Override
    public User getOrCreateActiveUserByEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }

        String normalizedEmail = email.trim();
        List<Long> authIds = jdbcTemplate.queryForList(
                getActiveUserAuthIdByEmailQuery,
                Long.class,
                normalizedEmail
        );
        if (authIds.isEmpty()) {
            return null;
        }

        User activeUser = getActiveUserByEmail(normalizedEmail);
        if (activeUser != null) {
            return activeUser;
        }

        List<User> existingUsers = jdbcTemplate.query(
                getUserByEmailQuery,
                userRowMapper,
                normalizedEmail
        );
        if (!existingUsers.isEmpty()) {
            return null;
        }

        jdbcTemplate.update(
                createUserQuery,
                authIds.get(0)
        );

        return getActiveUserByEmail(normalizedEmail);
    }
}


