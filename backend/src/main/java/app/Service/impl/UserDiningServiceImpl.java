package app.service.impl;


import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import jakarta.transaction.Transactional;


import app.dao.UserDiningDao;

import app.dto.AvailableSlotResponse;
import app.dto.CategoryItemResponse;
import app.dto.CategoryPageResponse;
import app.dto.CategoryResponse;
import app.dto.DiningAvailabilityResponse;
import app.dto.DiningBookingRequest;
import app.dto.DiningBookingResponse;
import app.dto.DiningEventResponse;
import app.dto.SeatingZoneResponse;

// Entity
import app.entity.Auth;
import app.entity.AvailableTable;
import app.entity.Booking;
import app.entity.Category;
import app.entity.Event;
import app.entity.Offer;
import app.entity.RestaurantDetails;
import app.entity.Review;
import app.entity.TimeSlot;
import app.entity.User;

// Exceptions
import app.exception.AccessDeniedException;
import app.exception.BookingNotFoundException;
import app.exception.EventNotAvailableException;
import app.exception.SlotExpiredException;

// Mappers
import app.mapper.DiningBookingResponseMapper;
import app.mapper.DiningEventResponseMapper;
import app.mapper.EventResponseMapper;

// Service
import app.repository.AuthRepository;
import app.service.UserDiningService;

// Utilities
import app.util.CommonEventUtil;
import app.util.DiningBookingValidator;
import app.util.GetNearByEvents;
import app.util.RatingCalculation;
import app.util.TableAllocationHandling;

@Service
public class UserDiningServiceImpl implements UserDiningService {

    @Autowired
    private UserDiningDao userDao;

    @Autowired
    private CommonEventUtil commonEventUtil;

    @Autowired
    private GetNearByEvents getNearByEvents;

    @Autowired
    private EventResponseMapper eventResponseMapper;

    @Autowired
    private RatingCalculation ratingCalculation;

    @Autowired
    private DiningEventResponseMapper diningEventResponseMapper;

    @Autowired
    private DiningBookingResponseMapper diningBookingResponseMapper;

    @Autowired
    private DiningBookingValidator diningBookingValidator;

    @Autowired
    private TableAllocationHandling tableAllocationHandling;

    @Autowired
    private AuthRepository authRepository;


    // =========================================================
    // CATEGORY EVENTS
    // =========================================================

    @Override
    public CategoryPageResponse getCategoryEvents(
            String categoryName,
            String subCategoryName,
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        // Client-supplied userId is not trusted.
        // Browsing remains available without login.
        String authenticatedUserId = getOptionalAuthenticatedUserId();

        List<Event> nearbyEvents =
                getNearByEvents.getNearbyEvents(
                        authenticatedUserId,
                        latitude,
                        longitude,
                        location,
                        radius
                );

        List<Event> allCategoryEvents = new ArrayList<>();
        List<Event> events = new ArrayList<>();

        // Filter events by category and subcategory.
        for (Event event : nearbyEvents) {

            if (event == null) {
                continue;
            }

            if (event.getCategoryName() == null
                    || categoryName == null
                    || !event.getCategoryName()
                            .equalsIgnoreCase(categoryName.trim())) {
                continue;
            }

            // Only registered dining events are included
            // when the requested category is Dining.
            if ("Dining".equalsIgnoreCase(categoryName)
                    && !userDao.isRegisteredDiningEvent(event)) {
                continue;
            }

            allCategoryEvents.add(event);

            if (subCategoryName == null
                    || subCategoryName.isBlank()
                    || subCategoryName.equalsIgnoreCase("All")) {

                events.add(event);
                continue;
            }

            // Dining subcategory filtering:
            // restaurant type or cuisine.
            if ("Dining".equalsIgnoreCase(categoryName)) {

                RestaurantDetails restaurantDetails =
                        userDao.getRestaurantDetails(event.getId());

                String restaurantType =
                        userDao.getDiningRestaurantType(
                                event.getVendorId()
                        );

                boolean typeMatches =
                        restaurantType != null
                        && !restaurantType.isBlank()
                        && restaurantType.trim()
                                .equalsIgnoreCase(
                                        subCategoryName.trim()
                                );

                boolean cuisineMatches =
                        restaurantDetails != null
                        && restaurantDetails.getCuisine() != null
                        && restaurantDetails.getCuisine().stream()
                                .filter(cuisine -> cuisine != null)
                                .anyMatch(cuisine ->
                                        cuisine.trim().equalsIgnoreCase(
                                                subCategoryName.trim()
                                        )
                                );

                if (typeMatches || cuisineMatches) {
                    events.add(event);
                }

            } else {

                // Generic category description filtering.
                String description = event.getEventDescription();

                if (description != null
                        && description.toLowerCase(Locale.ROOT)
                                .contains(
                                        subCategoryName.trim()
                                                .toLowerCase(Locale.ROOT)
                                )) {
                    events.add(event);
                }
            }
        }

        // Extract banner images.
        List<String> banners = events.stream()
                .filter(event -> event.getEventImages() != null
                        && !event.getEventImages().isEmpty())
                .map(event -> event.getEventImages().get(0))
                .filter(image -> image != null && !image.isBlank())
                .limit(5)
                .toList();

        // Calculate average ratings.
        Map<String, Double> averageRatings =
                ratingCalculation.calculateEventRatings(events);

        // Map category events.
        List<CategoryItemResponse> items =
                eventResponseMapper.categoryItemResponse(
                        events,
                        averageRatings
                );

        if (items.isEmpty()
                && !"Dining".equalsIgnoreCase(categoryName)) {

            throw new EventNotAvailableException(
                    "No " + categoryName
                            + " events are scheduled or available "
                            + "in the surrounding area"
            );
        }

        // Fetch categories.
        List<Category> categoryList =
                userDao.getCategories(categoryName);

        List<CategoryResponse> categories = new ArrayList<>();

        if (categoryList != null) {

            for (Category category : categoryList) {

                CategoryResponse response =
                        new CategoryResponse(
                                category.getCategoryId(),
                                category.getCategoryName(),
                                category.getCategoryImage(),
                                category.getLocation()
                        );

                categories.add(response);
            }
        }

        // Add restaurant types and cuisines for Dining.
        if ("Dining".equalsIgnoreCase(categoryName)) {

            Set<String> seenNames = new HashSet<>();

            for (CategoryResponse category : categories) {

                if (category.getCategoryName() != null) {
                    seenNames.add(
                            category.getCategoryName()
                                    .trim()
                                    .toLowerCase(Locale.ROOT)
                    );
                }
            }

            for (Event event : allCategoryEvents) {

                String fallbackImg =
                        (event.getEventImages() != null
                                && !event.getEventImages().isEmpty())
                                ? event.getEventImages().get(0)
                                : null;

                String restaurantType =
                        userDao.getDiningRestaurantType(
                                event.getVendorId()
                        );

                if (restaurantType != null
                        && !restaurantType.isBlank()
                        && seenNames.add(
                                restaurantType.trim()
                                        .toLowerCase(Locale.ROOT))) {

                    categories.add(
                            new CategoryResponse(
                                    restaurantType.trim(),
                                    restaurantType.trim(),
                                    fallbackImg,
                                    null
                            )
                    );
                }

                RestaurantDetails restaurantDetails =
                        userDao.getRestaurantDetails(event.getId());

                if (restaurantDetails != null
                        && restaurantDetails.getCuisine() != null) {

                    for (String cuisine :
                            restaurantDetails.getCuisine()) {

                        if (cuisine != null
                                && !cuisine.isBlank()
                                && seenNames.add(
                                        cuisine.trim()
                                                .toLowerCase(Locale.ROOT))) {

                            categories.add(
                                    new CategoryResponse(
                                            cuisine.trim(),
                                            cuisine.trim(),
                                            fallbackImg,
                                            null
                                    )
                            );
                        }
                    }
                }
            }
        }

        return new CategoryPageResponse(
                banners,
                categories,
                items
        );
    }


    // =========================================================
    // DINING EVENT DETAILS
    // =========================================================

    @Override
    public DiningEventResponse getDiningEvent(String eventId) {

        Event diningEvent = userDao.getDiningEvent(eventId);

        if (diningEvent == null
                || !userDao.isRegisteredDiningEvent(diningEvent)) {

            throw new EventNotAvailableException(
                    "Dining event not available: " + eventId
            );
        }

        // Increment click count.
        commonEventUtil.incrementClickCount(eventId);

        // Calculate average rating.
        double averageRating =
                ratingCalculation.calculateEventRating(eventId);

        // Fetch offers.
        List<Offer> offers = userDao.getOffers(eventId);

        // Fetch reviews.
        List<Review> reviews = userDao.getReviews(eventId);

        // Fetch restaurant details.
        RestaurantDetails restaurantDetails =
                userDao.getRestaurantDetails(eventId);

        // Fetch available seating zones from vendor tables.
        List<String> seatingZones =
                userDao.getSeatingZonesByVendor(diningEvent.getVendorId());

        return diningEventResponseMapper.eventDiningResponse(
                diningEvent,
                offers,
                reviews,
                restaurantDetails,
                averageRating,
                seatingZones
        );
    }


    // =========================================================
    // DINING HOURS
    // =========================================================

    @Override
    public List<Map<String, Object>> getDiningHoursByEventId(
            String eventId) {

        return userDao.getDiningHoursByEventId(eventId);
    }


    // =========================================================
    // DINING TABLE BOOKING
    // =========================================================

    @Override
    @Transactional
    public DiningBookingResponse bookingDining(
            String userId,
            String eventId,
            DiningBookingRequest request) {

        // 1. Resolve authenticated user.
        // Ignore the userId received from the client.
        User user = resolveActiveUser();

        String authenticatedUserId = user.getUserId();

        // 2. Validate guest count.
        diningBookingValidator.validateGuestCount(
                request.getNumberOfGuests()
        );

        // 3. Fetch dining event.
        Event event = userDao.getDiningEvent(eventId);

        if (event == null
                || !userDao.isRegisteredDiningEvent(event)) {

            throw new EventNotAvailableException(
                    "Dining event not available: " + eventId
            );
        }

        // 4. Validate seating zone.
        if (request.getZoneName() != null
                && !request.getZoneName().isBlank()) {

            List<String> seatingZones =
                    userDao.getSeatingZonesByVendor(
                            event.getVendorId()
                    );

            boolean validZone =
                    seatingZones != null
                    && seatingZones.stream()
                            .filter(zone -> zone != null)
                            .anyMatch(zone ->
                                    zone.trim().equalsIgnoreCase(
                                            request.getZoneName().trim()
                                    )
                            );

            if (!validZone) {
                throw new IllegalArgumentException(
                        "Invalid seating zone: "
                                + request.getZoneName()
                );
            }
        }

        // 5. Validate vendor.
        diningBookingValidator.validateVendor(event);

        // 6. Fetch active slot.
        TimeSlot slot = userDao.getActiveSlot(
                request.getSlotId(),
                event.getVendorId()
        );

        // 7. Validate slot.
        diningBookingValidator.validateSlot(slot);

        // 8. Validate booking date.
        diningBookingValidator.validateBookingDate(
                request.getBookingDate(),
                slot
        );

        // 9. Generate booking ID.
        String bookingId = generateBookingId();

        // 10. Create booking (kept PENDING until Razorpay payment verification confirms it).
        Booking booking = new Booking();

        String attendeeName = request.getAttendeeName() != null && !request.getAttendeeName().isBlank()
                ? request.getAttendeeName().trim()
                : user.getUserName();
        String attendeeEmail = request.getAttendeeEmail() != null && !request.getAttendeeEmail().isBlank()
                ? request.getAttendeeEmail().trim()
                : user.getEmail();
        String attendeePhone = request.getAttendeePhone() != null && !request.getAttendeePhone().isBlank()
                ? request.getAttendeePhone().trim()
                : (user.getPhoneno() != null ? String.valueOf(user.getPhoneno()) : null);

        booking.setBookingId(bookingId);
        booking.setUserId(authenticatedUserId);
        booking.setId(eventId);
        booking.setVendorId(event.getVendorId());
        booking.setBookingDate(request.getBookingDate());
        booking.setSlotId(request.getSlotId());
        booking.setNumberOfGuests(request.getNumberOfGuests());
        booking.setTotalAmount(BigDecimal.valueOf(100));
        booking.setAttendeeName(attendeeName);
        booking.setAttendeeEmail(attendeeEmail);
        booking.setAttendeePhone(attendeePhone);
        booking.setPaymentMethod("RAZORPAY");
        booking.setBookingStatus("PENDING");
        booking.setCreatedAt(LocalDateTime.now());
        booking.setCreatedBy(user.getRole());
        booking.setUpdatedAt(LocalDateTime.now());
        booking.setUpdatedBy(user.getRole());

        // 11. Save booking.
        userDao.saveBooking(booking);

        // 12. Allocate tables as RESERVED until Razorpay payment confirmation marks them BOOKED.
        AvailableTable allocatedTable = tableAllocationHandling.allocateTables(
                event.getVendorId(),
                bookingId,
                request.getBookingDate(),
                request.getSlotId(),
                request.getNumberOfGuests(),
                request.getZoneName(),
                request.getTableId()
        );

        // 13. Return PENDING booking response for Razorpay order creation & verification.
        return diningBookingResponseMapper.map(
                booking,
                slot,
                event,
                allocatedTable
        );
    }


    // =========================================================
    // CANCEL DINING BOOKING
    // =========================================================

    @Override
    @Transactional
    public DiningBookingResponse cancelDiningBooking(
            String bookingId,
            String userId) {

        // 1. Resolve authenticated user.
        User loggedInUser = resolveActiveUser();

        String authenticatedUserId = loggedInUser.getUserId();

        // 2. Fetch booking.
        Booking booking = userDao.getBooking(bookingId);

        if (booking == null) {
            throw new BookingNotFoundException(
                    "Booking not found: " + bookingId
            );
        }

        // 3. Validate booking ownership.
        if (!authenticatedUserId.equals(booking.getUserId())) {
            throw new AccessDeniedException(
                    "You are not authorized to cancel this booking"
            );
        }

        // 4. Validate booking status.
        if ("CANCELLED".equalsIgnoreCase(
                booking.getBookingStatus())) {

            throw new IllegalArgumentException(
                    "Booking is already cancelled"
            );
        }

        if (!"CONFIRMED".equalsIgnoreCase(
                booking.getBookingStatus())
                && !"PENDING".equalsIgnoreCase(
                        booking.getBookingStatus())) {

            throw new IllegalArgumentException(
                    "This booking cannot be cancelled"
            );
        }

        // 5. Update booking status.
        LocalDateTime now = LocalDateTime.now();

        userDao.updateBookingStatus(
                bookingId,
                "CANCELLED",
                loggedInUser.getRole(),
                now
        );

        // 6. Update table allocation status.
        userDao.updateTableBookingStatus(
                bookingId,
                "CANCELLED"
        );

        // 7. Update response object.
        booking.setBookingStatus("CANCELLED");
        booking.setUpdatedAt(now);
        booking.setUpdatedBy(loggedInUser.getRole());

        // 8. Fetch event and slot for response.
        Event event = userDao.getEventForBooking(
                booking.getId()
        );

        TimeSlot slot = userDao.getSlotForBooking(
                booking.getSlotId(),
                booking.getVendorId()
        );

        return diningBookingResponseMapper.map(
                booking,
                slot,
                event
        );
    }


    // =========================================================
    // DINING AVAILABILITY
    // =========================================================

    @Override
    public DiningAvailabilityResponse getDiningAvailability(
            String eventId,
            String bookingDate,
            String zoneName,
            int numberOfGuests) {
        return getDiningAvailability(
                eventId,
                bookingDate,
                zoneName,
                numberOfGuests,
                null
        );
    }

    @Override
    public DiningAvailabilityResponse getDiningAvailability(
            String eventId,
            String bookingDate,
            String zoneName,
            int numberOfGuests,
            String slotId) {

        // 1. Validate guest count.
        diningBookingValidator.validateGuestCount(
                numberOfGuests
        );

        // 2. Default booking date.
        if (bookingDate == null || bookingDate.isBlank()) {
            bookingDate = LocalDate.now(
                    ZoneId.of("Asia/Kolkata")
            ).toString();
        }

        // 3. Validate booking date.
        diningBookingValidator.validateBookingDate(
                bookingDate,
                null
        );

        // 4. Fetch dining event.
        Event event = userDao.getDiningEvent(eventId);

        if (event == null
                || !userDao.isRegisteredDiningEvent(event)) {

            throw new EventNotAvailableException(
                    "Dining event not available: " + eventId
            );
        }

        // 5. Fetch active time slots.
        List<TimeSlot> activeSlots =
                userDao.getActiveSlots(event.getVendorId());

        List<AvailableSlotResponse> slotResponses =
                new ArrayList<>();

        // 6. Prepare date and time.
        LocalDate parsedDate = LocalDate.parse(bookingDate);

        ZoneId indiaZone = ZoneId.of("Asia/Kolkata");

        boolean isTodayBooking = parsedDate.equals(
                LocalDate.now(indiaZone)
        );

        LocalTime nowKolkata = LocalTime.now(indiaZone);

        Set<String> seenSlotTimes = new HashSet<>();

        // 7. Process slots.
        if (activeSlots != null) {

            for (TimeSlot slot : activeSlots) {

                if (!"ACTIVE".equalsIgnoreCase(slot.getStatus())) {
                    continue;
                }

                if (slot.getSlotDate() != null
                        && !slot.getSlotDate().isBlank()
                        && !slot.getSlotDate().trim().equals(bookingDate)) {
                    continue;
                }

                // Skip expired slots.
                try {
                    diningBookingValidator.validateBookingDate(
                            bookingDate,
                            slot
                    );
                } catch (SlotExpiredException | app.exception.SlotNotAvailableException exception) {
                    continue;
                }

                LocalTime startLocal =
                        parseFlexibleTime(slot.getSlotStartTime());

                LocalTime endLocal =
                        parseFlexibleTime(slot.getSlotEndTime());

                // Expand opening windows into hourly intervals.
                if (startLocal != null
                        && endLocal != null
                        && endLocal.isAfter(startLocal.plusHours(1))) {

                    LocalTime cursor = startLocal;

                    while (cursor.isBefore(endLocal)) {

                        String timeKey = cursor.format(
                                DateTimeFormatter.ofPattern("HH:mm")
                        );

                        if ((!isTodayBooking
                                || cursor.isAfter(nowKolkata))
                                && seenSlotTimes.add(timeKey)) {

                            String expandedSlotId =
                                    slot.getSlotId() + "_" + timeKey;

                            List<AvailableTable> tables =
                                    (zoneName == null
                                            || zoneName.isBlank())
                                            ? userDao.getAvailableTables(
                                                    event.getVendorId(),
                                                    bookingDate,
                                                    expandedSlotId
                                            )
                                            : userDao.getAvailableTablesByZone(
                                                    event.getVendorId(),
                                                    bookingDate,
                                                    expandedSlotId,
                                                    zoneName
                                            );

                            int availableTables =
                                    countSuitableTables(
                                            tables,
                                            numberOfGuests
                                    );

                            AvailableSlotResponse slotResponse =
                                    new AvailableSlotResponse();

                            slotResponse.setSlotId(expandedSlotId);

                            slotResponse.setSlotStartTime(
                                    cursor.format(
                                            DateTimeFormatter.ofPattern(
                                                    "hh:mm a",
                                                    Locale.ENGLISH
                                            )
                                    )
                            );

                            slotResponse.setAvailableTables(
                                    availableTables
                            );

                            slotResponse.setAvailable(
                                    availableTables > 0
                            );

                            slotResponses.add(slotResponse);
                        }

                        cursor = cursor.plusHours(1);
                    }

                    continue;
                }

                List<AvailableTable> tables =
                        (zoneName == null || zoneName.isBlank())
                                ? userDao.getAvailableTables(
                                        event.getVendorId(),
                                        bookingDate,
                                        slot.getSlotId()
                                )
                                : userDao.getAvailableTablesByZone(
                                        event.getVendorId(),
                                        bookingDate,
                                        slot.getSlotId(),
                                        zoneName
                                );

                int availableTables = countSuitableTables(
                        tables,
                        numberOfGuests
                );

                AvailableSlotResponse slotResponse =
                        new AvailableSlotResponse();

                slotResponse.setSlotId(slot.getSlotId());
                slotResponse.setSlotStartTime(
                        slot.getSlotStartTime()
                );
                slotResponse.setAvailableTables(
                        availableTables
                );
                slotResponse.setAvailable(
                        availableTables > 0
                );

                slotResponses.add(slotResponse);
            }
        }

        // 8. Build table & zone availability metadata for this vendor.
        List<AvailableTable> vendorTables =
                userDao.getVendorTables(event.getVendorId());

        int maxGuests = vendorTables == null
                ? 0
                : vendorTables.stream()
                        .mapToInt(AvailableTable::getCapacity)
                        .max()
                        .orElse(0);

        Map<String, Integer> zoneTableCounts = new LinkedHashMap<>();

        if (vendorTables != null) {
            for (AvailableTable table : vendorTables) {
                String zName = table.getZoneName();
                if (zName != null && !zName.isBlank()) {
                    String trimmedZone = zName.trim();
                    zoneTableCounts.putIfAbsent(trimmedZone, 0);
                    if (table.getCapacity() >= numberOfGuests) {
                        zoneTableCounts.put(
                                trimmedZone,
                                zoneTableCounts.get(trimmedZone) + 1
                        );
                    }
                }
            }
        }

        List<AvailableTable> responseTables;
        if (slotResponses.isEmpty()) {
            responseTables = List.of();
        } else if (slotId != null && !slotId.isBlank()) {
            responseTables = (zoneName == null || zoneName.isBlank())
                    ? userDao.getAvailableTables(event.getVendorId(), bookingDate, slotId.trim())
                    : userDao.getAvailableTablesByZone(event.getVendorId(), bookingDate, slotId.trim(), zoneName.trim());
        } else {
            responseTables = new ArrayList<>();
            if (vendorTables != null) {
                for (AvailableTable table : vendorTables) {
                    String zName = table.getZoneName();
                    if (zoneName == null
                            || zoneName.isBlank()
                            || (zName != null && zName.trim().equalsIgnoreCase(zoneName.trim()))) {
                        responseTables.add(table);
                    }
                }
            }
        }

        List<String> seatingAreas = new ArrayList<>(zoneTableCounts.keySet());
        List<SeatingZoneResponse> seatingZones = new ArrayList<>();
        for (Map.Entry<String, Integer> entry : zoneTableCounts.entrySet()) {
            SeatingZoneResponse zoneDto = new SeatingZoneResponse();
            zoneDto.setZoneName(entry.getKey());
            zoneDto.setAvailableTables(entry.getValue());
            zoneDto.setAvailable(entry.getValue() > 0);
            seatingZones.add(zoneDto);
        }

        // 9. Build availability response.
        DiningAvailabilityResponse response =
                new DiningAvailabilityResponse();

        response.setEventId(eventId);
        response.setBookingDate(bookingDate);
        response.setNumberOfGuests(numberOfGuests);
        response.setMaxGuests(maxGuests);
        response.setSeatingAreas(seatingAreas);
        response.setSeatingZones(seatingZones);
        response.setTables(responseTables);
        response.setTimeSlots(slotResponses);

        return response;
    }


    private String getAuthenticatedEmail() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getPrincipal() == null
                || "anonymousUser".equals(
                        authentication.getPrincipal())) {

            throw new AccessDeniedException(
                    "User is not authenticated"
            );
        }

        Object principal = authentication.getPrincipal();

        if (!(principal instanceof String email)
                || email.isBlank()) {

            throw new AccessDeniedException(
                    "Invalid authentication principal"
            );
        }

        return email.trim();
    }


    
    private User resolveActiveUser() {

        String email = getAuthenticatedEmail();

        User user = resolveUserByEmail(email);

        if (user == null) {
            throw new AccessDeniedException(
                    "Active user account was not found"
            );
        }

        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new AccessDeniedException(
                    "User account is not active"
            );
        }

        return user;
    }

    private User resolveUserByEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }

        String trimmedEmail = email.trim();
        User user = userDao.getActiveUserByEmail(trimmedEmail);
        if (user != null) {
            return user;
        }

        Auth auth = authRepository.getByEmail(trimmedEmail);
        if (auth == null || !auth.isEmailVerified()) {
            return null;
        }

        String authStatus = auth.getStatus() == null ? "" : auth.getStatus().trim().toUpperCase(Locale.ROOT);
        if ("PENDING".equals(authStatus)
                || "REJECTED".equals(authStatus)
                || "SUSPENDED".equals(authStatus)
                || "BLOCKED".equals(authStatus)
                || "INACTIVE".equals(authStatus)) {
            return null;
        }

        User fallbackUser = new User();
        fallbackUser.setUserId(String.valueOf(auth.getId()));
        fallbackUser.setUserName(auth.getName());
        fallbackUser.setEmail(auth.getEmail());
        fallbackUser.setRole(
                auth.getRole() != null && !auth.getRole().isBlank()
                        ? auth.getRole().trim()
                        : "USER"
        );
        fallbackUser.setStatus("ACTIVE");
        if (auth.getPhone() != null && !auth.getPhone().isBlank()) {
            try {
                fallbackUser.setPhoneno(Long.parseLong(auth.getPhone().trim()));
            } catch (NumberFormatException ignored) {
            }
        }
        return fallbackUser;
    }


    /**
     * Returns the existing user's ID when authenticated.
     * Returns null for anonymous browsing.
     *
     * Does not create a user.
     */
    private String getOptionalAuthenticatedUserId() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getPrincipal() == null
                || "anonymousUser".equals(
                        authentication.getPrincipal())) {

            return null;
        }

        Object principal = authentication.getPrincipal();

        if (!(principal instanceof String email)
                || email.isBlank()) {
            return null;
        }

        User user = resolveUserByEmail(email.trim());

        return user == null ? null : user.getUserId();
    }


    // =========================================================
    // OTHER HELPER METHODS
    // =========================================================

    private static LocalTime parseFlexibleTime(String raw) {

        if (raw == null || raw.isBlank()) {
            return null;
        }

        String time = raw.trim();

        try {
            return LocalTime.parse(
                    time.length() > 8
                            ? time.substring(0, 8)
                            : time
            );
        } catch (Exception ignored) {
            // Try 12-hour time format.
        }

        try {
            return LocalTime.parse(
                    time,
                    DateTimeFormatter.ofPattern(
                            "h:mm a",
                            Locale.ENGLISH
                    )
            );
        } catch (Exception ignored) {
            return null;
        }
    }


    private int countSuitableTables(
            List<AvailableTable> tables,
            int numberOfGuests) {

        if (tables == null || tables.isEmpty()) {
            return 0;
        }

        return (int) tables.stream()
                .filter(table ->
                        table.getCapacity() >= numberOfGuests
                )
                .count();
    }


    private String generateBookingId() {

        String latestId = userDao.getLatestBookingId();

        if (latestId == null || latestId.isBlank()) {
            return "CSBK001";
        }

        int nextNumber =
                Integer.parseInt(latestId.substring(4)) + 1;

        return String.format(
                "CSBK%03d",
                nextNumber
        );
    }
}




