package app.Service.impl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.stereotype.Service;

import app.dao.UserDao;
import app.dto.ApplyCouponRequest;
import app.dto.ApplyCouponResponse;
import app.dto.CouponApplicableDetailsResponse;
import app.dto.CouponResponse;
import app.dto.EventResponse;
import app.dto.NearbyStoreCandidate;
import app.dto.PaymentConfirmationRequest;
import app.dto.RatingSummary;
import app.dto.ReviewRequest;
import app.dto.ReviewResponse;
import app.dto.StatusUpdate;
import app.dto.StoreBookingRequest;
import app.dto.StoreBookingResponse;
import app.dto.StoreCategoryResponse;
import app.dto.StoreDetailsResponse;
import app.dto.StoreListResponse;
import app.dto.StoreProductResponse;
import app.dto.UserResponse;
import app.dto.UserUpdateProfileRequest;
import app.entity.Booking;
import app.entity.Coupon;
import app.entity.Event;
import app.entity.StoreBooking;
import app.entity.StoreCategory;
import app.entity.StoreProduct;
import app.entity.User;
import app.exception.AccessDeniedException;
import app.exception.BadRequestException;
import app.exception.EventNotAvailableException;
import app.exception.InsufficientQuantityException;
import app.exception.ResourceNotFoundException;
import app.exception.UserIdNotFoundException;

import app.mapper.EventResponseMapper;
import app.mapper.UserResponseMapper;
import app.Service.UserService;
import app.util.CommonEventUtil;
import app.util.DistanceCalculator;
import app.util.OfferCalculation;

@Service
public class UserServiceImpl implements UserService {

        @Autowired
        private UserDao userDao;
        @Autowired
        private UserResponseMapper mapper;

        @Autowired
        private EventResponseMapper eventRespnseMapper;

        @Autowired
        private CommonEventUtil commonEventUtil;

        @Override
        public List<Event> getAllEvents(
                        String userId,
                        Double latitude,
                        Double longitude,
                        String location,
                        double radius) {

                List<Event> event = userDao.getAllEvents(
                                userId,
                                latitude,
                                longitude,
                                location,
                                radius);

                if (event.isEmpty()) {
                        throw new EventNotAvailableException(
                                        "Events are not scheduled or available in the surrounding area");
                }

                return event;
        }

        @Override
        public UserResponse getUser(String user_id) {

                try {
                        User user = userDao.getUser(user_id);
                        return mapper.userResponse(user);

                } catch (EmptyResultDataAccessException e) {
                        throw new UserIdNotFoundException("User not found");
                }
        }

        @Override
        public String updateProfileById(
                        String user_id,
                        String role,
                        UserUpdateProfileRequest userProfile) {

                User user = userDao.getUser(user_id);

                if (!user.getUserId().equals(user_id)
                                || role.equals("VENDOR")) {

                        throw new AccessDeniedException(
                                        "You cannot have access to modify profile ");
                }

                return userDao.updateProfileById(
                                user_id,
                                role,
                                userProfile);
        }

        @Override
        public String updateStatus(
                        String user_id,
                        String role,
                        StatusUpdate status) {

                User user = userDao.getUser(user_id);

                if (!user.getUserId().equals(user_id)
                                || role.equals("VENDOR")) {

                        throw new AccessDeniedException(
                                        "You cannot have access to modify profile ");
                }

                return userDao.updateStatus(
                                user_id,
                                role,
                                status);
        }

        @Override
        public List<StoreCategoryResponse> getNearbyStoreCategories(
                        Double latitude,
                        Double longitude,
                        double radius) throws BadRequestException {
                return getNearbyStoreCategories(latitude, longitude, radius, null);
        }

        @Override
        public List<StoreCategoryResponse> getNearbyStoreCategories(
                        Double latitude,
                        Double longitude,
                        double radius,
                        String location) throws BadRequestException {

                if (latitude != null && (latitude < -90 || latitude > 90)) {
                        throw new BadRequestException(
                                        "Latitude must be between -90 and 90");
                }
                if (longitude != null && (longitude < -180 || longitude > 180)) {
                        throw new BadRequestException(
                                        "Longitude must be between -180 and 180");
                }
                if (latitude != null && longitude != null && radius <= 0) {
                        throw new BadRequestException(
                                        "Radius must be greater than 0");
                }

                List<StoreCategory> allCategories = userDao.getAllStoreCategories();
                List<StoreCategory> categories;

                boolean hasLocationFilter = location != null && !location.isBlank()
                                && !location.equalsIgnoreCase("All")
                                && !location.equalsIgnoreCase("All Cities");

                if (hasLocationFilter) {
                        categories = allCategories.stream()
                                        .filter(cat -> matchesCategoryLocation(cat.getLocation(), location))
                                        .toList();
                } else if (latitude != null && longitude != null) {
                        List<Event> nearbyEvents = userDao.getActiveStoreEvents().stream()
                                        .filter(event -> event.getLatitude() != null)
                                        .filter(event -> event.getLongitude() != null)
                                        .filter(event -> DistanceCalculator.calculateDistance(
                                                        latitude,
                                                        longitude,
                                                        event.getLatitude(),
                                                        event.getLongitude()) <= radius)
                                        .toList();

                        if (nearbyEvents.isEmpty()) {
                                categories = allCategories;
                        } else {
                                Set<String> categoryIds = nearbyEvents.stream()
                                                .map(Event::getCategoryId)
                                                .filter(Objects::nonNull)
                                                .collect(java.util.stream.Collectors.toSet());
                                List<String> nearbyLocations = nearbyEvents.stream()
                                                .map(Event::getEventLocation)
                                                .filter(loc -> loc != null && !loc.isBlank())
                                                .distinct()
                                                .toList();

                                List<StoreCategory> matched = allCategories.stream()
                                                .filter(cat -> (cat.getCategoryId() != null
                                                                && categoryIds.contains(cat.getCategoryId()))
                                                                || nearbyLocations.stream().anyMatch(
                                                                                loc -> matchesCategoryLocation(
                                                                                                cat.getLocation(),
                                                                                                loc)))
                                                .toList();
                                categories = matched.isEmpty() ? allCategories : matched;
                        }
                } else {
                        categories = allCategories;
                }

                Map<String, StoreCategory> deduplicated = new LinkedHashMap<>();
                for (StoreCategory category : categories) {
                        if (category == null || category.getCategoryName() == null
                                        || category.getCategoryName().isBlank()) {
                                continue;
                        }
                        String key = category.getCategoryName().trim().toLowerCase();
                        StoreCategory existing = deduplicated.get(key);
                        if (existing == null || ((existing.getImage() == null || existing.getImage().isBlank())
                                        && category.getImage() != null && !category.getImage().isBlank())) {
                                deduplicated.put(key, category);
                        }
                }

                return new ArrayList<>(deduplicated.values()).stream()
                                .map(category -> {
                                        StoreCategoryResponse result = new StoreCategoryResponse();

                                        result.setCategoryId(category.getCategoryId());
                                        result.setCategoryName(category.getCategoryName());
                                        result.setImage(category.getImage());
                                        result.setLocation(category.getLocation());

                                        return result;
                                })
                                .toList();

        }

        private static final Map<String, List<String>> CITY_LOCALITY_ALIASES = Map.of(
                        "chennai", List.of("chennai", "madras", "adyar", "t. nagar", "t nagar", "anna nagar",
                                        "alwarpet", "nungambakkam", "besant nagar", "mylapore", "velachery",
                                        "guindy", "omr", "ecr", "kilpauk", "tambaram", "porur", "koyambedu",
                                        "thiruvanmiyur", "egmore", "triplicane", "royapettah", "kodambakkam"),
                        "mumbai", List.of("mumbai", "bombay", "bandra", "andheri", "colaba", "juhu", "dadar",
                                        "powai", "worli", "lower parel", "navi mumbai", "thane", "kurla",
                                        "borivali", "goregaon", "malad"),
                        "bengaluru", List.of("bengaluru", "bangalore", "koramangala", "indiranagar", "whitefield",
                                        "hsr", "hsr layout", "jayanagar", "mg road", "electronic city",
                                        "marathahalli", "bellandur", "jp nagar", "hebbal"),
                        "delhi", List.of("delhi", "new delhi", "ncr", "connaught place", "hauz khas",
                                        "saket", "dwarka", "rohini", "noida", "gurugram", "gurgaon",
                                        "vasant kunj", "karol bagh"),
                        "hyderabad", List.of("hyderabad", "secunderabad", "hitec city", "gachibowli", "jubilee hills",
                                        "banjara hills", "madhapur", "kondapur", "kukatpally"),
                        "kolkata", List.of("kolkata", "calcutta", "park street", "salt lake", "new town",
                                        "howrah", "ballygunge", "alipore"),
                        "pune", List.of("pune", "koregaon park", "kothrud", "viman nagar", "baner",
                                        "hinjewadi", "wakad", "shivajinagar", "hadapsar"));

        private static String normalizeLocationText(String raw) {
                if (raw == null)
                        return "";
                return raw.trim().toLowerCase().replace("bangalore", "bengaluru");
        }

        private static String resolveCityKey(String normalizedLocation) {
                if (normalizedLocation.isBlank())
                        return "";
                for (Map.Entry<String, List<String>> entry : CITY_LOCALITY_ALIASES.entrySet()) {
                        for (String alias : entry.getValue()) {
                                if (normalizedLocation.contains(alias)) {
                                        return entry.getKey();
                                }
                        }
                }
                return "";
        }

        private static boolean matchesCategoryLocation(String categoryLocation, String targetLocation) {
                if (categoryLocation == null || categoryLocation.isBlank()) {
                        return false;
                }
                if (targetLocation == null || targetLocation.isBlank()) {
                        return true;
                }
                String normalizedCat = normalizeLocationText(categoryLocation);
                String normalizedTarget = normalizeLocationText(targetLocation);
                if (normalizedCat.contains(normalizedTarget) || normalizedTarget.contains(normalizedCat)) {
                        return true;
                }
                String catCity = resolveCityKey(normalizedCat);
                String targetCity = resolveCityKey(normalizedTarget);
                return !catCity.isBlank() && catCity.equals(targetCity);
        }

        @Override
        public List<Event> getStoreByCategory(String categoryId) {

                List<Event> events = userDao.getStoreByCategory(categoryId);

                if (events.isEmpty()) {
                        throw new EventNotAvailableException(
                                        "No stores are available for this category");
                }

                return events;
        }

        @Override
        public List<StoreListResponse> getAllStores(String categoryName) {
                return userDao.getAllStores(categoryName);
        }

        @Override
        public List<StoreListResponse> getStores(
                        String categoryName,
                        Double latitude,
                        Double longitude,
                        String location,
                        Double radius) {

                // Validate that latitude and longitude are supplied together.
                if ((latitude == null && longitude != null)
                                || (latitude != null && longitude == null)) {

                        throw new BadRequestException(
                                        "Latitude and longitude must be provided together");
                }

                boolean isAllCategory = categoryName == null || categoryName.isBlank()
                                || categoryName.equalsIgnoreCase("Stores") || categoryName.equalsIgnoreCase("All");

                // Case 1: User supplied coordinates.
                // Retrieve nearby stores and apply distance filtering.
                if (latitude != null && longitude != null) {

                        double searchRadius = radius != null ? radius : 10.0;

                        List<StoreListResponse> stores = getNearbyStores(
                                        latitude,
                                        longitude,
                                        location,
                                        searchRadius);

                        // Case 2: Nearby stores filtered by category.
                        if (!isAllCategory) {
                                List<StoreListResponse> filtered = stores.stream()
                                                .filter(store -> store.getStoreCategory() != null)
                                                .filter(store -> store.getStoreCategory()
                                                                .equalsIgnoreCase(categoryName.trim()))
                                                .toList();
                                if (!filtered.isEmpty()) {
                                        return filtered;
                                }
                        }

                        if (!stores.isEmpty()) {
                                return stores;
                        }
                }

                // Case 2: Location supplied
                if (location != null && !location.isBlank() && !location.equalsIgnoreCase("All")
                                && !location.equalsIgnoreCase("All Cities")) {
                        List<NearbyStoreCandidate> candidates = getStoresByLocation(location.trim());
                        if (!candidates.isEmpty()) {
                                List<StoreListResponse> locStores = candidates.stream()
                                                .map(store -> new StoreListResponse(
                                                                store.getStoreId(),
                                                                store.getStoreName(),
                                                                store.getStoreLogo(),
                                                                store.getStoreLocation(),
                                                                store.getStoreCategory(),
                                                                store.getOffer()))
                                                .toList();

                                if (!isAllCategory) {
                                        List<StoreListResponse> filtered = locStores.stream()
                                                        .filter(s -> s.getStoreCategory() != null
                                                                        && s.getStoreCategory().equalsIgnoreCase(
                                                                                        categoryName.trim()))
                                                        .toList();
                                        return filtered;
                                }
                                return locStores;
                        }
                        return List.of();
                }

                // Case 3: Category supplied without location
                if (!isAllCategory) {
                        return getAllStores(categoryName.trim());
                }

                // Case 4: Return all stores across all locations
                return getAllStores("Stores");
        }

        @Override
        public List<StoreListResponse> getNearbyStores(
                        double latitude,
                        double longitude,
                        String location,
                        double radius) {

                // Validate latitude
                if (!Double.isFinite(latitude)
                                || latitude < -90
                                || latitude > 90) {

                        throw new BadRequestException(
                                        "Latitude must be between -90 and 90");
                }

                // Validate longitude
                if (!Double.isFinite(longitude)
                                || longitude < -180
                                || longitude > 180) {

                        throw new BadRequestException(
                                        "Longitude must be between -180 and 180");
                }

                // Validate radius
                if (!Double.isFinite(radius)
                                || radius <= 0
                                || radius > 100) {

                        throw new BadRequestException(
                                        "Radius must be greater than 0 and must not exceed 100 km");
                }

                String targetLocation = (location != null && !location.isBlank() && !location.equalsIgnoreCase("All"))
                                ? location.trim()
                                : "";

                // Fetch candidate stores from the selected city or all if location is not set.
                // Coordinates are available internally for distance calculation.
                List<NearbyStoreCandidate> candidates = userDao.getNearbyStores(targetLocation);

                // Calculate distances, filter stores within the radius,
                // and convert candidates to the existing response DTO.
                return candidates.stream()

                                // Ignore candidates without coordinates.
                                .filter(store -> store.getLatitude() != null)
                                .filter(store -> store.getLongitude() != null)

                                // Keep stores within the requested radius.
                                .filter(store -> DistanceCalculator.calculateDistance(
                                                latitude,
                                                longitude,
                                                store.getLatitude(),
                                                store.getLongitude()) <= radius)

                                // Return only the five fields in StoreListResponse.
                                .map(store -> new StoreListResponse(
                                                store.getStoreId(),
                                                store.getStoreName(),
                                                store.getStoreLogo(),
                                                store.getStoreLocation(),
                                                store.getStoreCategory(),
                                                store.getOffer()))

                                .toList();
        }

        // Fetch all eligible stores in the selected city without radius filtering.
        public List<NearbyStoreCandidate> getStoresByLocation(String location) {

                if (location == null || location.isBlank() || location.equalsIgnoreCase("All")
                                || location.equalsIgnoreCase("All Cities")) {
                        return userDao.getStoresByLocation("");
                }

                return userDao.getStoresByLocation(location.trim());
        }

        @Override
        public List<StoreListResponse> filterStoresByCategory(String storeCategory) {
                return userDao.filterStoresByCategory(storeCategory);
        }

        @Override
        public StoreDetailsResponse getStoresDetails(String storeId) {

                commonEventUtil.incrementClickCount(storeId);

                StoreDetailsResponse response = userDao.getStoresDetails(storeId);

                if (response != null && response.getRatingSummary() != null) {
                        calculateRatingDistributionPercentages(response.getRatingSummary());
                }

                return response;
        }

        private void calculateRatingDistributionPercentages(RatingSummary summary) {

                int[] counts = {
                                safeCount(summary.getFiveStarCount()),
                                safeCount(summary.getFourStarCount()),
                                safeCount(summary.getThreeStarCount()),
                                safeCount(summary.getTwoStarCount()),
                                safeCount(summary.getOneStarCount())
                };

                int total = 0;

                for (int count : counts) {
                        total += count;
                }

                int[] percentages = new int[5];

                if (total > 0) {

                        int[] remainders = new int[5];
                        int allocated = 0;

                        for (int i = 0; i < 5; i++) {

                                int numerator = counts[i] * 100;

                                percentages[i] = numerator / total;
                                remainders[i] = numerator % total;

                                allocated += percentages[i];
                        }

                        int remaining = 100 - allocated;
                        boolean[] used = new boolean[5];

                        while (remaining > 0) {

                                int bestIndex = -1;

                                for (int i = 0; i < 5; i++) {

                                        if (counts[i] > 0 && !used[i] &&
                                                        (bestIndex == -1 ||
                                                                        remainders[i] > remainders[bestIndex])) {

                                                bestIndex = i;
                                        }
                                }

                                if (bestIndex == -1) {
                                        break;
                                }

                                percentages[bestIndex]++;
                                used[bestIndex] = true;
                                remaining--;
                        }
                }

                summary.setFiveStarPercentage(percentages[0]);
                summary.setFourStarPercentage(percentages[1]);
                summary.setThreeStarPercentage(percentages[2]);
                summary.setTwoStarPercentage(percentages[3]);
                summary.setOneStarPercentage(percentages[4]);
        }

        private int safeCount(Integer count) {
                return count == null ? 0 : Math.max(count, 0);
        }

        private StoreProductResponse mapStoreProductResponse(StoreProduct product) {
                StoreProductResponse response = new StoreProductResponse();

                response.setProductId(product.getProductId());
                response.setVendorId(product.getVendorId());
                response.setSubcategoryId(product.getSubcategoryId());
                response.setBrand(product.getBrand());
                response.setStockStatus(product.getStockStatus());
                response.setOriginalPrice(product.getOriginalPrice());
                response.setDiscountPercentage(product.getDiscountPercentage());
                response.setRating(product.getRating());
                response.setProductName(product.getProductName());
                response.setProductDescription(product.getProductDescription());
                response.setProductPrice(product.getProductPrice());
                response.setAvailableQuantity(product.getAvailableQuantity());
                response.setProductImage(product.getProductImage());

                return response;
        }

        @Override
        public List<StoreProductResponse> getProducts() {

                List<StoreProduct> products = userDao.getProducts();

                return products.stream()
                                .map(this::mapStoreProductResponse)
                                .toList();
        }

        @Override
        public List<StoreProductResponse> getProductsByStoreId(String storeId) {

                List<StoreProduct> products = userDao.getProductsByStoreId(storeId);

                return products.stream()
                                .map(this::mapStoreProductResponse)
                                .toList();
        }

        @Override
        public List<java.util.Map<String, Object>> getStoreHoursByStoreId(String storeId) {
                return userDao.getStoreHoursByStoreId(storeId);
        }

        @Override
        public StoreProductResponse getProductById(String productId) {

                StoreProduct product = userDao.getProductById(productId);

                if (product == null) {
                        throw new ResourceNotFoundException("Product not found");
                }

                return mapStoreProductResponse(product);
        }

        @Override
        public List<ReviewResponse> getRecentStoreReviews(String storeId) {

                return userDao.getRecentStoreReviews(storeId);
        }

        @Override
        public ReviewResponse addStoreReview(ReviewRequest request) {

                if (request == null || request.getId() == null || request.getId().isBlank()) {
                        throw new BadRequestException("Target ID is required");
                }
                if (request.getUserId() == null || request.getUserId().isBlank()) {
                        throw new BadRequestException("User ID is required");
                }
                if (request.getRating() == null || request.getRating() < 1 || request.getRating() > 5) {
                        throw new BadRequestException("Rating must be between 1 and 5");
                }
                if (request.getReviewComment() == null || request.getReviewComment().isBlank()) {
                        throw new BadRequestException("Review comment is required");
                }

                String resolvedUserName = request.getUserName();
                if (resolvedUserName == null || resolvedUserName.isBlank()) {
                        User user = userDao.getUser(request.getUserId().trim());
                        resolvedUserName = (user != null && user.getUserName() != null && !user.getUserName().isBlank())
                                        ? user.getUserName()
                                        : "Customer";
                }

                String resolvedCategory = (request.getCategoryName() != null && !request.getCategoryName().isBlank())
                                ? request.getCategoryName().trim()
                                : "Stores";

                return userDao.addStoreReview(
                                request.getId().trim(),
                                request.getUserId().trim(),
                                resolvedUserName.trim(),
                                resolvedCategory,
                                request.getRating(),
                                request.getReviewComment().trim());
        }

        @Override
        public ReviewResponse updateStoreReview(String reviewId, ReviewRequest request) {
                if (reviewId == null || reviewId.isBlank()) {
                        throw new IllegalArgumentException("reviewId is required");
                }
                if (request == null || request.getRating() == null || request.getRating() < 1
                                || request.getRating() > 5) {
                        throw new IllegalArgumentException("rating must be between 1 and 5");
                }
                if (request.getReviewComment() == null || request.getReviewComment().isBlank()) {
                        throw new IllegalArgumentException("reviewComment is required");
                }
                return userDao.updateStoreReview(
                                reviewId.trim(),
                                request.getRating(),
                                request.getReviewComment().trim());
        }

        @Override
        public void deleteStoreReview(String reviewId) {
                if (reviewId != null && !reviewId.isBlank()) {
                        userDao.deleteStoreReview(reviewId.trim());
                }
        }

        // COMMAND:
        // Fetch all active and currently valid coupons
        // for the coupon list screen.
        @Override
        public List<CouponResponse> getCouponList() {

                // COMMAND:
                // Get active coupons through the existing UserDao.
                List<Coupon> coupons = userDao.getActiveCoupons();

                // COMMAND:
                // Convert each Coupon entity into the response object.
                return coupons.stream()
                                .map(coupon -> {

                                        // COMMAND:
                                        // Create the coupon response object.
                                        CouponResponse response = new CouponResponse();

                                        // COMMAND:
                                        // Set the coupon name/category.
                                        response.setName(
                                                        coupon.getName());

                                        // COMMAND:
                                        // Set the coupon description.
                                        response.setDescription(
                                                        coupon.getDescription());

                                        // COMMAND:
                                        // Set the coupon code.
                                        response.setCouponCode(
                                                        coupon.getCouponCode());

                                        // COMMAND:
                                        // Set the image file name.
                                        response.setImage(
                                                        coupon.getImage());

                                        // COMMAND:
                                        // Set the discount display text.
                                        response.setDiscountDisplay(
                                                        coupon.getDiscountDisplay());

                                        response.setCategoryId(
                                                        coupon.getCategoryId());

                                        return response;
                                })
                                .toList();
        }

        // COMMAND:
        // Validate the booking and coupon,
        // then calculate the final booking amount.
        @Override
        public ApplyCouponResponse applyCoupon(
                        ApplyCouponRequest request) {

                // COMMAND:
                // Fetch the booking using its unique booking ID.
                Booking booking;

                try {
                        booking = userDao.getBookingById(
                                        request.getBookingId());

                } catch (EmptyResultDataAccessException e) {

                        // COMMAND:
                        // Stop when the booking does not exist.
                        throw new RuntimeException(
                                        "Booking not found");
                }

                // COMMAND:
                // Coupon can only be applied to a pending booking.
                if (!"PENDING".equalsIgnoreCase(
                                booking.getBookingStatus())) {

                        throw new RuntimeException(
                                        "Coupon can be applied only to pending booking");
                }

                // COMMAND:
                // Fetch the selected coupon using the coupon ID.
                Coupon coupon;

                try {
                        coupon = userDao.getCouponById(
                                        request.getCouponId());

                } catch (EmptyResultDataAccessException e) {

                        // COMMAND:
                        // Stop when the selected coupon does not exist.
                        throw new RuntimeException(
                                        "Coupon not found");
                }

                // COMMAND:
                // Make sure the coupon is currently ACTIVE.
                if (!"ACTIVE".equalsIgnoreCase(
                                coupon.getStatus())) {

                        throw new RuntimeException(
                                        "Coupon is not active");
                }

                // COMMAND:
                // Get today's date for coupon validity validation.
                LocalDate today = LocalDate.now();

                // COMMAND:
                // Reject the coupon when it has not started yet.
                if (today.isBefore(coupon.getValidFrom())) {

                        throw new RuntimeException(
                                        "Coupon is not yet valid");
                }

                // COMMAND:
                // Reject the coupon when it has expired.
                if (today.isAfter(coupon.getValidUntil())) {

                        throw new RuntimeException(
                                        "Coupon has expired");
                }

                // Weekday / Weekend validation
                LocalDateTime now = LocalDateTime.now();

                if ("WEEKEND".equalsIgnoreCase(coupon.getOfferType())) {

                        if (!OfferCalculation.isWeekend(now)) {
                                throw new RuntimeException(
                                                "This coupon is valid only on weekends");
                        }
                }

                if ("WEEKDAY".equalsIgnoreCase(coupon.getOfferType())) {

                        if (!OfferCalculation.isWeekday(now)) {
                                throw new RuntimeException(
                                                "This coupon is valid only on weekdays");
                        }
                }

                // COMMAND:
                // Get the original booking amount.
                BigDecimal bookingAmount = booking.getTotalAmount();

                // COMMAND:
                // Validate the minimum booking amount required
                // for the selected coupon.
                if (coupon.getMinimumBookingAmount() != null
                                && bookingAmount.compareTo(
                                                coupon.getMinimumBookingAmount()) < 0) {

                        throw new RuntimeException(
                                        "Minimum booking amount required is "
                                                        + coupon.getMinimumBookingAmount());
                }

                // COMMAND:
                // Calculate the offer amount using the offer type,
                // discount type, discount value and maximum discount.
                BigDecimal offerAmount = OfferCalculation.calculateDiscount(
                                bookingAmount,
                                coupon.getDiscountValue(),
                                coupon.getDiscountType(),
                                coupon.getOfferType(),
                                coupon.getMaximumDiscount());

                // COMMAND:
                // Calculate the final booking amount after applying
                // the coupon discount.
                BigDecimal finalAmount = OfferCalculation.calculateFinalAmount(
                                bookingAmount,
                                offerAmount);

                // COMMAND:
                // Create the coupon application response.
                ApplyCouponResponse response = new ApplyCouponResponse();

                // COMMAND:
                // Set the original booking amount.
                response.setTotalAmount(
                                bookingAmount);

                // COMMAND:
                // Set the calculated offer amount.
                response.setOfferAmount(
                                offerAmount);

                // COMMAND:
                // Set the final amount after applying the coupon.
                response.setFinalAmount(
                                finalAmount);

                // COMMAND:
                // Return the coupon calculation result.
                return response;
        }

        @Override
        public CouponApplicableDetailsResponse getApplicableCouponDetails(
                        String couponId) {

                // Get coupon details for discount calculation
                Coupon coupon;

                try {
                        coupon = userDao.getCouponById(couponId);

                } catch (EmptyResultDataAccessException e) {

                        throw new RuntimeException("Coupon not found");
                }

                // Check coupon status
                if (!"ACTIVE".equalsIgnoreCase(coupon.getStatus())) {

                        throw new RuntimeException("Coupon is not active");
                }

                // Check coupon validity dates
                LocalDate today = LocalDate.now();

                if (today.isBefore(coupon.getValidFrom())) {

                        throw new RuntimeException("Coupon is not yet valid");
                }

                if (today.isAfter(coupon.getValidUntil())) {

                        throw new RuntimeException("Coupon has expired");
                }

                // Check weekday / weekend offer
                LocalDateTime now = LocalDateTime.now();

                if ("WEEKEND".equalsIgnoreCase(coupon.getOfferType())) {

                        if (!OfferCalculation.isWeekend(now)) {

                                throw new RuntimeException(
                                                "This coupon is valid only on weekends");
                        }
                }

                if ("WEEKDAY".equalsIgnoreCase(coupon.getOfferType())) {

                        if (!OfferCalculation.isWeekday(now)) {

                                throw new RuntimeException(
                                                "This coupon is valid only on weekdays");
                        }
                }

                // Get category details
                CouponApplicableDetailsResponse response;

                try {

                        response = userDao.getApplicableCouponDetails(couponId);

                } catch (EmptyResultDataAccessException e) {

                        throw new RuntimeException(
                                        "Applicable category details not found");
                }

                // Original category price
                BigDecimal categoryPrice = response.getCategoryPrice();

                // Check minimum amount
                if (coupon.getMinimumBookingAmount() != null
                                && categoryPrice.compareTo(
                                                coupon.getMinimumBookingAmount()) < 0) {

                        throw new RuntimeException(
                                        "Minimum booking amount required is "
                                                        + coupon.getMinimumBookingAmount());
                }

                // Calculate discount
                BigDecimal offerAmount = OfferCalculation.calculateDiscount(
                                categoryPrice,
                                coupon.getDiscountValue(),
                                coupon.getDiscountType(),
                                coupon.getOfferType(),
                                coupon.getMaximumDiscount());

                // Calculate amount after discount
                BigDecimal totalAmount = OfferCalculation.calculateFinalAmount(
                                categoryPrice,
                                offerAmount);

                // Set calculated values in response
                response.setOfferAmount(offerAmount);
                response.setTotalAmount(totalAmount);

                return response;
        }

}
