

package app.dao.impl;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.UserDao;
import app.dto.ContactSupportRequest;
import app.dto.CouponApplicableDetailsResponse;
import app.dto.NearbyStoreCandidate;
import app.dto.ReviewRequest;
import app.dto.ReviewResponse;
import app.dto.StatusUpdate;
import app.dto.StoreDetailsResponse;
import app.dto.StoreListResponse;
import app.dto.SupportRequestResponse;
import app.dto.UserUpdateProfileRequest;
import app.entity.Booking;
import app.entity.Coupon;
import app.entity.Event;
import app.entity.Review;
import app.entity.StoreCategory;
import app.entity.StoreProduct;
import app.entity.User;
import app.exception.UserIdNotFoundException;
import app.mapper.CouponApplicableDetailsRowMapper;
import app.mapper.CouponRowMapper;
import app.mapper.EventRowMapper;
import app.mapper.NearbyStoreCandidateRowMapper;
import app.mapper.StoreCategoryRowMapper;
import app.mapper.StoreListRowMapper;
import app.mapper.StoreProductRowMapper;
import app.mapper.UserMapper;
import app.mapper.UserRowMapper;
import app.mapper.UserStoreDetailsRowMapper;
import app.util.GetNearByEvents;
import app.util.GetPopularityEvents;
import app.util.WeekEndEvents;

@Repository
public class UserDaoImpl implements UserDao {

    // ==========================================
    // JDBC TEMPLATE
    // ==========================================

    @Autowired
    private JdbcTemplate jdbcTemplate;


    // ==========================================
    // SQL QUERIES
    // ==========================================

    @Value("${event.getActiveEvents}")
    private String getActiveEventsQuery;

    @Value("${store.getActiveStoreEvents}")
    private String getActiveStoreEventsQuery;

    @Value("${store.getAllStoreCategories}")
    private String getAllStoreCategoriesQuery;

    @Value("${user.getUserById}")
    private String getUserByIdQuery;

    @Value("${user.updateUser}")
    private String updateUserQuery;

    @Value("${user.updateUserStatus}")
    private String updateUserStatusQuery;

    @Value("${store.getCategoryById}")
    private String getCategoryByIdQuery;

    @Value("${store.getStoreByCategory}")
    private String getStoreByCategoryQuery;

    @Value("${store.getAllStores}")
    private String getAllStoresQuery;

    @Value("${store.getAllActiveStores}")
    private String getAllActiveStoresQuery;

    @Value("${store.getStoresDetails}")
    private String getStoresDetailsQuery;

    @Value("${store.filterByCategory}")
    private String filterStoresByCategoryQuery;

    @Value("${store.getNearbyStores}")
    private String getNearbyStoresQuery;

    @Value("${store.getStoresByLocation}")
    private String getStoresByLocationQuery;

    @Value("${store.getProducts}")
    private String getProductsQuery;

    @Value("${store.getProductsByStoreId}")
    private String getProductsByStoreIdQuery;

    @Value("${store.getStoreHoursByStoreId}")
    private String getStoreHoursByStoreIdQuery;

    @Value("${store.getStorePhotosByVendorId}")
    private String getStorePhotosByVendorIdQuery;

    @Value("${store.getProductById}")
    private String getProductByIdQuery;

    @Value("${review.insert}")
    private String insertReviewQuery;

    @Value("${review.getRecentReviews}")
    private String getRecentReviewsQuery;

    @Value("${coupon.getActiveCoupons}")
    private String getActiveCouponsQuery;

    @Value("${coupon.getCouponById}")
    private String getCouponByIdQuery;

    @Value("${coupon.getBookingById}")
    private String getBookingByIdQuery;

    @Value("${coupon.getApplicableDetails}")
    private String getApplicableDetailsQuery;

    @Value("${review.update}")
    private String updateReviewQuery;

    @Value("${review.getById}")
    private String getReviewByIdQuery;

    @Value("${review.getTargetIdByReviewId}")
    private String getTargetIdByReviewIdQuery;

    @Value("${review.deleteById}")
    private String deleteReviewByIdQuery;

    @Value("${review.getStatsByTargetId}")
    private String getReviewStatsByTargetIdQuery;

    @Value("${review.syncEventRating}")
    private String syncEventRatingQuery;

    @Value("${review.syncActivityRating}")
    private String syncActivityRatingQuery;

    @Value("${review.syncPlayVenueRating}")
    private String syncPlayVenueRatingQuery;

    @Value("${review.syncStoreDetailsRating}")
    private String syncStoreDetailsRatingQuery;

    @Value("${review.syncStoreProductRating}")
    private String syncStoreProductRatingQuery;

    @Value("${support.submitRequest}")
    private String submitSupportRequestQuery;

    @Value("${support.getUserRequests}")
    private String getUserSupportRequestsQuery;


    // ==========================================
    // ROW MAPPERS
    // ==========================================

    @Autowired
    private UserRowMapper userRowMapper;

    @Autowired
    private EventRowMapper eventRowMapper;

    @Autowired
    private StoreCategoryRowMapper storeCategoryRowMapper;

    @Autowired
    private StoreListRowMapper storeListRowMapper;

    @Autowired
    private NearbyStoreCandidateRowMapper nearbyStoreCandidateRowMapper;

    @Autowired
    private UserStoreDetailsRowMapper userStoreDetailsRowMapper;

    @Autowired
    private StoreProductRowMapper storeProductRowMapper;

    @Autowired
    private CouponRowMapper couponRowMapper;

    @Autowired
    private CouponApplicableDetailsRowMapper couponApplicableDetailsRowMapper;

    @Autowired
    private UserMapper userMapper;


    // ==========================================
    // EXISTING EVENT UTILITIES
    // ==========================================

    @Autowired
    private GetNearByEvents getNearEvents;

    @Autowired
    private GetPopularityEvents getPopularityEvents;

    @Autowired
    private WeekEndEvents weekEndEvents;


    // ==========================================
    // HOME SCREEN EVENTS
    // ==========================================

    private List<Event> getNearbyEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        return getNearEvents.getNearbyEvents(
                userId,
                latitude,
                longitude,
                location,
                radius);
    }

    @Override
    public List<Event> getAllEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        return getNearbyEvents(
                userId,
                latitude,
                longitude,
                location,
                radius);
    }

    @Override
    public List<Event> TopPopularityEvent(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        return getPopularityEvents.getPopularityEvents(
                userId,
                latitude,
                longitude,
                location,
                radius);
    }

    @Override
    public List<Event> weekEndEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        return weekEndEvents.getWeekendEvents(
                userId,
                latitude,
                longitude,
                location,
                radius);
    }

    @Override
    public List<Event> getActiveEvents() {

        return jdbcTemplate.query(
                getActiveEventsQuery,
                eventRowMapper);
    }


    // ==========================================
    // USER OPERATIONS
    // ==========================================

    @Override
    public User getUser(String id) {

        try {
            return jdbcTemplate.queryForObject(
                    getUserByIdQuery,
                    userRowMapper,
                    id);

        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public String updateProfileById(
            String user_id,
            String role,
            UserUpdateProfileRequest dto) {

        User existingUser = getUser(user_id);

        if (existingUser == null) {
            throw new UserIdNotFoundException("user not found");
        }

        userMapper.updateUserFromDto(
                existingUser,
                dto);

        existingUser.setUpdatedAt(LocalDateTime.now());
        existingUser.setUpdatedBy(role);

        jdbcTemplate.update(
                updateUserQuery,
                existingUser.getUserName(),
                existingUser.getEmail(),
                existingUser.getPhoneno(),
                existingUser.getPassword(),
                existingUser.getUserLocation(),
                existingUser.getUpdatedBy(),
                existingUser.getUserId());

        return "Profile updated successfully";
    }

    @Override
    public String updateStatus(
            String user_id,
            String role,
            StatusUpdate status) {

        User existingUser = getUser(user_id);

        if (existingUser == null) {
            throw new UserIdNotFoundException("user not found");
        }

        existingUser.setStatus(status.getStatus());
        existingUser.setUpdatedAt(LocalDateTime.now());
        existingUser.setUpdatedBy(role);

        jdbcTemplate.update(
                updateUserStatusQuery,
                existingUser.getStatus(),
                existingUser.getUserId());

        return "status updated successfully";
    }


    // ==========================================
    // STORE EVENTS
    // ==========================================

    @Override
    public List<Event> getActiveStoreEvents() {

        return jdbcTemplate.query(
                getActiveStoreEventsQuery,
                eventRowMapper);
    }


    // ==========================================
    // STORE CATEGORY
    // ==========================================

    @Override
    public StoreCategory getCategoryById(String categoryId) {

        return jdbcTemplate.query(
                        getCategoryByIdQuery,
                        storeCategoryRowMapper,
                        categoryId,
                        categoryId)
                .stream()
                .findFirst()
                .orElse(null);
    }

    @Override
    public List<StoreCategory> getAllStoreCategories() {

        return jdbcTemplate.query(
                getAllStoreCategoriesQuery,
                storeCategoryRowMapper);
    }

    @Override
    public List<Event> getStoreByCategory(String categoryId) {

        return jdbcTemplate.query(
                getStoreByCategoryQuery,
                eventRowMapper,
                categoryId);
    }


    // ==========================================
    // STORE LIST
    // ==========================================

    @Override
    public List<StoreListResponse> getAllStores(String categoryName) {

        if (categoryName == null || categoryName.isBlank() || categoryName.equalsIgnoreCase("Stores") || categoryName.equalsIgnoreCase("All")) {
            return jdbcTemplate.query(
                    getAllActiveStoresQuery,
                    storeListRowMapper);
        }

        return jdbcTemplate.query(
                getAllStoresQuery,
                storeListRowMapper,
                categoryName,
                categoryName,
                categoryName,
                categoryName,
                categoryName);
    }

    @Override
    public List<StoreListResponse> filterStoresByCategory(String storeCategory) {

        if (storeCategory == null || storeCategory.isBlank() || storeCategory.equalsIgnoreCase("Stores") || storeCategory.equalsIgnoreCase("All")) {
            return jdbcTemplate.query(
                    getAllActiveStoresQuery,
                    storeListRowMapper);
        }

        return jdbcTemplate.query(
                filterStoresByCategoryQuery,
                storeListRowMapper,
                storeCategory,
                storeCategory,
                storeCategory,
                storeCategory,
                storeCategory,
                storeCategory,
                storeCategory);
    }


    // ==========================================
    // NEARBY STORES
    // ==========================================

    @Override
    public List<NearbyStoreCandidate> getNearbyStores(String location) {

        if (location == null || location.isBlank() || location.equalsIgnoreCase("All") || location.equalsIgnoreCase("All Cities")) {
            return jdbcTemplate.query(
                    getAllActiveStoresQuery,
                    nearbyStoreCandidateRowMapper);
        }

        return jdbcTemplate.query(
                getNearbyStoresQuery,
                nearbyStoreCandidateRowMapper,
                location,
                location,
                location,
                location,
                location,
                location);
    }

    @Override
    public List<NearbyStoreCandidate> getStoresByLocation(String location) {

        if (location == null || location.isBlank() || location.equalsIgnoreCase("All") || location.equalsIgnoreCase("All Cities")) {
            return jdbcTemplate.query(
                    getAllActiveStoresQuery,
                    nearbyStoreCandidateRowMapper);
        }

        return jdbcTemplate.query(
                getStoresByLocationQuery,
                nearbyStoreCandidateRowMapper,
                location,
                location,
                location,
                location,
                location,
                location);
    }


    // ==========================================
    // STORE DETAILS
    // ==========================================

    @Override
    public StoreDetailsResponse getStoresDetails(String storeId) {

        StoreDetailsResponse response = jdbcTemplate.query(
                        getStoresDetailsQuery,
                        userStoreDetailsRowMapper,
                        storeId,
                        storeId,
                        storeId)
                .stream()
                .findFirst()
                .orElse(null);

        if (response != null && response.getVendorId() != null && !response.getVendorId().isBlank()) {
            populateStorePhotos(response);
        }

        return response;
    }

    private void populateStorePhotos(StoreDetailsResponse response) {
        List<Map<String, Object>> photos = jdbcTemplate.queryForList(
                getStorePhotosByVendorIdQuery,
                response.getVendorId());

        if (photos.isEmpty()) {
            return;
        }

        Set<String> gallery = new LinkedHashSet<>();
        if (response.getEventImages() != null) {
            for (String url : response.getEventImages()) {
                if (url != null && !url.isBlank()) {
                    gallery.add(url.trim());
                }
            }
        }

        List<Map<String, Object>> catalogue = new ArrayList<>();
        Set<String> seenCatalogueUrls = new LinkedHashSet<>();
        if (response.getEventCatalogue() != null) {
            for (Map<String, Object> entry : response.getEventCatalogue()) {
                catalogue.add(entry);
                Object existingUrl = entry.get("url") != null ? entry.get("url") : entry.get("image");
                if (existingUrl != null) {
                    seenCatalogueUrls.add(String.valueOf(existingUrl).trim());
                }
            }
        }

        for (Map<String, Object> row : photos) {
            String url = row.get("photo_url") != null ? String.valueOf(row.get("photo_url")).trim() : "";
            if (url.isBlank()) {
                continue;
            }
            String type = row.get("photo_type") != null ? String.valueOf(row.get("photo_type")).trim().toUpperCase() : "GALLERY";
            if ("CATALOGUE".equals(type)) {
                if (seenCatalogueUrls.add(url)) {
                    Map<String, Object> entry = new LinkedHashMap<>();
                    entry.put("image", url);
                    entry.put("url", url);
                    catalogue.add(entry);
                }
            } else {
                gallery.add(url);
            }
        }

        response.setEventImages(new ArrayList<>(gallery));
        response.setEventCatalogue(catalogue);
    }


    // ==========================================
    // STORE REVIEWS
    // ==========================================

    @Override
    public List<ReviewResponse> getRecentStoreReviews(String storeId) {

        return jdbcTemplate.query(
                getRecentReviewsQuery,
                (rs, rowNum) -> {
                    ReviewResponse review = new ReviewResponse();
                    review.setReviewId(rs.getString("review_id"));
                    review.setUserId(rs.getString("user_id"));
                    review.setUserName(rs.getString("user_name"));
                    review.setRating(rs.getObject("rating", Double.class));
                    review.setReview(rs.getString("review_comment"));
                    if (rs.getTimestamp("created_at") != null) {
                        review.setCreatedAt(rs.getTimestamp("created_at").toLocalDateTime());
                    }
                    return review;
                },
                storeId);
    }

    @Override
    public ReviewResponse addStoreReview(
            String storeId,
            String userId,
            String userName,
            String categoryName,
            Double rating,
            String reviewComment) {

        String reviewId = "CSREW-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String safeCategory = (categoryName != null && !categoryName.isBlank()) ? categoryName.trim() : "Stores";

        jdbcTemplate.update(
                insertReviewQuery,
                reviewId,
                storeId,
                userId,
                userName,
                safeCategory,
                rating,
                reviewComment,
                userId);

        syncReviewStats(storeId);

        ReviewResponse response = new ReviewResponse();
        response.setReviewId(reviewId);
        response.setUserId(userId);
        response.setUserName(userName);
        response.setRating(rating);
        response.setReview(reviewComment);
        response.setCreatedAt(LocalDateTime.now());
        return response;
    }

    @Override
    public ReviewResponse updateStoreReview(String reviewId, Double rating, String reviewComment) {
        if (reviewId == null || reviewId.isBlank()) {
            throw new IllegalArgumentException("reviewId is required");
        }
        jdbcTemplate.update(
                updateReviewQuery,
                rating,
                reviewComment,
                reviewId);

        List<ReviewResponse> rows = jdbcTemplate.query(
                getReviewByIdQuery,
                (rs, rowNum) -> {
                    ReviewResponse review = new ReviewResponse();
                    review.setReviewId(rs.getString("review_id"));
                    review.setUserId(rs.getString("user_id"));
                    review.setUserName(rs.getString("user_name"));
                    review.setRating(rs.getObject("rating", Double.class));
                    review.setReview(rs.getString("review_comment"));
                    if (rs.getTimestamp("created_at") != null) {
                        review.setCreatedAt(rs.getTimestamp("created_at").toLocalDateTime());
                    }
                    String targetId = rs.getString("target_id");
                    if (targetId != null && !targetId.isBlank()) {
                        syncReviewStats(targetId);
                    }
                    return review;
                },
                reviewId);

        if (!rows.isEmpty()) {
            return rows.get(0);
        }
        ReviewResponse fallback = new ReviewResponse();
        fallback.setReviewId(reviewId);
        fallback.setRating(rating);
        fallback.setReview(reviewComment);
        return fallback;
    }

    @Override
    public void deleteStoreReview(String reviewId) {
        if (reviewId == null || reviewId.isBlank()) return;
        String targetId = null;
        try {
            List<String> ids = jdbcTemplate.queryForList(
                    getTargetIdByReviewIdQuery,
                    String.class,
                    reviewId);
            if (!ids.isEmpty()) {
                targetId = ids.get(0);
            }
        } catch (Exception ignored) {}

        jdbcTemplate.update(deleteReviewByIdQuery, reviewId);
        if (targetId != null && !targetId.isBlank()) {
            syncReviewStats(targetId);
        }
    }

    private void syncReviewStats(String storeId) {
        try {
            List<Map<String, Object>> statsList = jdbcTemplate.queryForList(
                    getReviewStatsByTargetIdQuery,
                    storeId);
            if (!statsList.isEmpty() && statsList.get(0) != null) {
                Map<String, Object> stats = statsList.get(0);
                Number avgNum = (Number) stats.get("avg_rating");
                Number cntNum = (Number) stats.get("cnt");
                Double newAvg = (avgNum != null) ? avgNum.doubleValue() : 0.0;
                Integer newCount = (cntNum != null) ? cntNum.intValue() : 0;

                try {
                    jdbcTemplate.update(syncEventRatingQuery, newAvg, storeId);
                } catch (Exception ignored) {}
                try {
                    jdbcTemplate.update(syncActivityRatingQuery, newAvg, newCount, storeId);
                } catch (Exception ignored) {}
                try {
                    jdbcTemplate.update(syncPlayVenueRatingQuery, newAvg, newCount, storeId);
                } catch (Exception ignored) {}
                try {
                    jdbcTemplate.update(syncStoreDetailsRatingQuery, newAvg, newCount, storeId);
                } catch (Exception ignored) {}
                try {
                    jdbcTemplate.update(syncStoreProductRatingQuery, newAvg, newCount, storeId);
                } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {}
    }

    // ==========================================
    // STORE PRODUCTS
    // ==========================================

    @Override
    public List<StoreProduct> getProducts() {

        return jdbcTemplate.query(
                getProductsQuery,
                storeProductRowMapper);
    }

    @Override
    public List<StoreProduct> getProductsByStoreId(String storeId) {

        return jdbcTemplate.query(
                getProductsByStoreIdQuery,
                storeProductRowMapper,
                storeId,
                storeId,
                storeId,
                storeId,
                storeId,
                storeId);
    }

    @Override
    public List<java.util.Map<String, Object>> getStoreHoursByStoreId(String storeId) {

        return jdbcTemplate.queryForList(
                getStoreHoursByStoreIdQuery,
                storeId,
                storeId,
                storeId,
                storeId);
    }

    @Override
    public StoreProduct getProductById(String productId) {

        return jdbcTemplate.query(
                        getProductByIdQuery,
                        storeProductRowMapper,
                        productId,
                        productId)
                .stream()
                .findFirst()
                .orElse(null);
    }


    // ==========================================
    // COUPONS
    // ==========================================

    @Override
    public List<Coupon> getActiveCoupons() {

        return jdbcTemplate.query(
                getActiveCouponsQuery,
                couponRowMapper);
    }

    @Override
    public Coupon getCouponById(String couponId) {

        try {
            return jdbcTemplate.queryForObject(
                    getCouponByIdQuery,
                    couponRowMapper,
                    couponId);

        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }


    // ==========================================
    // BOOKING
    // ==========================================

    @Override
    public Booking getBookingById(String bookingId) {

        try {
            return jdbcTemplate.queryForObject(
                    getBookingByIdQuery,
                    (rs, rowNum) -> {

                        Booking booking = new Booking();

                        booking.setBookingId(
                                rs.getString("booking_id"));

                        booking.setUserId(
                                rs.getString("user_id"));

                        booking.setTotalAmount(
                                rs.getBigDecimal("total_amount"));

                        booking.setBookingStatus(
                                rs.getString("booking_status"));

                        return booking;
                    },
                    bookingId);

        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }


    // ==========================================
    // APPLICABLE COUPON DETAILS
    // ==========================================

    @Override
    public CouponApplicableDetailsResponse getApplicableCouponDetails(
            String couponId) {

        try {
            return jdbcTemplate.queryForObject(
                    getApplicableDetailsQuery,
                    couponApplicableDetailsRowMapper,
                    couponId);

        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public int submitSupportRequest(ContactSupportRequest request) {
        return jdbcTemplate.update(
                submitSupportRequestQuery,
                request.getUserId(),
                request.getName(),
                request.getEmail(),
                request.getSubject(),
                request.getMessage()
        );
    }

    @Override
    public List<SupportRequestResponse> getUserSupportRequests(String userId) {
        return jdbcTemplate.query(getUserSupportRequestsQuery, (rs, rowNum) -> {
            Timestamp timestamp = rs.getTimestamp("created_at");

            return new SupportRequestResponse(
                    rs.getInt("id"),
                    rs.getString("user_id"),
                    rs.getString("name"),
                    rs.getString("email"),
                    rs.getString("subject"),
                    rs.getString("message"),
                    rs.getString("status"),
                    timestamp != null ? timestamp.toLocalDateTime() : null
            );
        }, userId);
    }

}
