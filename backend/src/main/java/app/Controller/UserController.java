package app.Controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.CrossOrigin;

import app.dto.ApplyCouponRequest;
import app.dto.ApplyCouponResponse;
import app.dto.CouponApplicableDetailsResponse;
import app.dto.CouponResponse;
import app.dto.NearbyStoreCandidate;
import app.dto.ReviewRequest;
import app.dto.ReviewResponse;
import app.dto.StatusUpdate;
import app.dto.StoreDetailsResponse;
import app.dto.StoreListResponse;
import app.dto.StoreProductResponse;
import app.dto.UserUpdateProfileRequest;
import app.entity.Event;
import app.Service.impl.UserServiceImpl;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/user")
@Validated
public class UserController {

        @Autowired
        private UserServiceImpl userService;

        @GetMapping("/list")
        public ResponseEntity<?> getAllEvents(
                        @RequestParam(required = false) String userId,
                        @RequestParam(required = false) Double latitude,
                        @RequestParam(required = false) Double longitude,
                        @RequestParam(required = false) String location,
                        @RequestParam(defaultValue = "10") double radius) {

                List<Event> event = userService.getAllEvents(
                                userId,
                                latitude,
                                longitude,
                                location,
                                radius);

                return new ResponseEntity<>(
                                event,
                                HttpStatus.OK);
        }

        @GetMapping("/{id}")
        public ResponseEntity<?> getUser(
                        @PathVariable String id) {

                return new ResponseEntity<>(
                                userService.getUser(id),
                                HttpStatus.OK);
        }

        @PutMapping("/profile/update")
        public ResponseEntity<?> updateProfileById(
                        @RequestParam String userId,
                        @RequestParam String role,
                        @RequestBody UserUpdateProfileRequest userUpdate) {

                return new ResponseEntity<>(
                                userService.updateProfileById(
                                                userId,
                                                role,
                                                userUpdate),
                                HttpStatus.OK);
        }

        @PutMapping("/updateStatus")
        public ResponseEntity<?> updateStatus(
                        @RequestParam String userId,
                        @RequestParam String role,
                        @RequestBody StatusUpdate status) {

                return new ResponseEntity<>(
                                userService.updateStatus(
                                                userId,
                                                role,
                                                status),
                                HttpStatus.OK);
        }

        @GetMapping("/store/categories")
        public ResponseEntity<?> getNearbyStoreCategories(
                        @RequestParam(required = false) Double latitude,
                        @RequestParam(required = false) Double longitude,
                        @RequestParam(required = false) String location,
                        @RequestParam(defaultValue = "10") double radius) {

                return ResponseEntity.ok(
                                userService.getNearbyStoreCategories(
                                                latitude,
                                                longitude,
                                                radius,
                                                location));
        }

        @GetMapping("/store/nearby")
        public ResponseEntity<?> getNearbyStores(

                        @RequestParam @DecimalMin(value = "-90.0", message = "Latitude must be at least -90") @DecimalMax(value = "90.0", message = "Latitude must not exceed 90") double latitude,

                        @RequestParam @DecimalMin(value = "-180.0", message = "Longitude must be at least -180") @DecimalMax(value = "180.0", message = "Longitude must not exceed 180") double longitude,

                        @RequestParam(required = false) String location,

                        @RequestParam(defaultValue = "10") @DecimalMin(value = "0.1", message = "Radius must be greater than zero") @DecimalMax(value = "100.0", message = "Radius must not exceed 100 km") double radius) {

                return ResponseEntity.ok(
                                userService.getNearbyStores(
                                                latitude,
                                                longitude,
                                                location,
                                                radius));
        }

        @GetMapping("/store/by-location")
        public ResponseEntity<?> getStoresByLocation(
                        @RequestParam String location) {

                List<NearbyStoreCandidate> stores = userService.getStoresByLocation(location);

                return ResponseEntity.ok(stores);
        }

        @GetMapping("/store/category")
        public ResponseEntity<List<StoreListResponse>> getAllStores(
                        @RequestParam String categoryName) {

                List<StoreListResponse> stores = userService.getAllStores(categoryName);

                return ResponseEntity.ok(stores);
        }

        @GetMapping("/store/list")
        public ResponseEntity<List<StoreListResponse>> getStores(

                        @RequestParam(required = false) String categoryName,

                        @RequestParam(required = false) Double latitude,

                        @RequestParam(required = false) Double longitude,

                        @RequestParam(required = false) String location,

                        @RequestParam(required = false, defaultValue = "10") Double radius) {

                List<StoreListResponse> stores = userService.getStores(
                                categoryName,
                                latitude,
                                longitude,
                                location,
                                radius);

                return ResponseEntity.ok(stores);
        }

        @GetMapping("/store/filter")
        public ResponseEntity<?> filterStoresByCategory(

                        @RequestParam String storeCategory) {

                return ResponseEntity.ok(
                                userService.filterStoresByCategory(storeCategory));
        }

        @GetMapping("/store/{storeId}")
        public ResponseEntity<StoreDetailsResponse> getStoreDetails(
                        @PathVariable String storeId) {

                StoreDetailsResponse response = userService.getStoresDetails(storeId);

                return ResponseEntity.ok(response);
        }

        @GetMapping("/store/products")
        public ResponseEntity<List<StoreProductResponse>> getProducts() {

                return ResponseEntity.ok(
                                userService.getProducts());
        }

        @GetMapping("/store/{storeId}/products")
        public ResponseEntity<List<StoreProductResponse>> getProductsByStoreId(
                        @PathVariable String storeId) {

                return ResponseEntity.ok(
                                userService.getProductsByStoreId(storeId));
        }

        @GetMapping("/store/{storeId}/hours")
        public ResponseEntity<List<java.util.Map<String, Object>>> getStoreHoursByStoreId(
                        @PathVariable String storeId) {

                return ResponseEntity.ok(
                                userService.getStoreHoursByStoreId(storeId));
        }

        @GetMapping("/store/product/{productId}")
        public ResponseEntity<StoreProductResponse> getProductById(
                        @PathVariable String productId) {

                return ResponseEntity.ok(
                                userService.getProductById(productId));
        }

        @GetMapping({ "/store/{storeId}/reviews", "/reviews/{storeId}" })
        public ResponseEntity<List<ReviewResponse>> getStoreReviews(
                        @PathVariable String storeId) {

                return ResponseEntity.ok(
                                userService.getRecentStoreReviews(storeId));
        }

        @PostMapping({ "/store/review", "/review", "/reviews" })
        public ResponseEntity<ReviewResponse> addStoreReview(
                        @RequestBody ReviewRequest request) {

                return ResponseEntity.ok(
                                userService.addStoreReview(request));
        }

        @PutMapping({ "/store/review/{reviewId}", "/review/{reviewId}", "/reviews/{reviewId}" })
        public ResponseEntity<ReviewResponse> updateStoreReview(
                        @PathVariable String reviewId,
                        @RequestBody ReviewRequest request) {

                return ResponseEntity.ok(
                                userService.updateStoreReview(reviewId, request));
        }

        @DeleteMapping({ "/store/review/{reviewId}", "/review/{reviewId}", "/reviews/{reviewId}" })
        public ResponseEntity<Void> deleteStoreReview(
                        @PathVariable String reviewId) {

                userService.deleteStoreReview(reviewId);
                return ResponseEntity.noContent().build();
        }

        // COMMAND:
        // Return all active and currently valid coupons.
        @GetMapping("/coupon/list")
        public ResponseEntity<?> getCouponList() {

                // COMMAND:
                // Get the coupon list through the existing UserServiceImpl.
                List<CouponResponse> coupons = userService.getCouponList();

                // COMMAND:
                // Return the coupon list with HTTP 200 OK.
                return ResponseEntity.ok(coupons);
        }

        // COMMAND:
        // Apply the selected coupon to the user's booking
        // and return the calculated amount.
        @PostMapping("/coupon/apply")
        public ResponseEntity<?> applyCoupon(
                        @RequestBody ApplyCouponRequest request) {

                // COMMAND:
                // Apply the coupon through the existing UserServiceImpl.
                ApplyCouponResponse response = userService.applyCoupon(request);

                // COMMAND:
                // Return the calculated coupon result with HTTP 200 OK.
                return ResponseEntity.ok(response);
        }

        @GetMapping("/store/coupon/{couponId}")
        public ResponseEntity<CouponApplicableDetailsResponse> getApplicableCouponDetails(
                        @PathVariable @NotBlank(message = "Coupon ID is required") String couponId) {

                CouponApplicableDetailsResponse response = userService.getApplicableCouponDetails(couponId);

                return ResponseEntity.ok(response);
        }

}
