package app.controller;


import org.springframework.beans.factory.annotation.Autowired;

import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;

import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;


import app.dto.CategoryPageResponse;
import app.dto.DiningAvailabilityResponse;
import app.dto.DiningBookingRequest;
import app.dto.DiningBookingResponse;
import app.dto.DiningEventResponse;
import app.service.impl.UserDiningServiceImpl;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/user")
public class UserDiningController {

    @Autowired
    private UserDiningServiceImpl userService;


    
    @GetMapping("/category")
    public ResponseEntity<?> getCategoryEvents(

            @RequestParam String categoryName,

            @RequestParam(required = false) String subCategoryName,

            @RequestParam(required = false) String userId,

            @RequestParam(required = false) Double latitude,

            @RequestParam(required = false) Double longitude,

            @RequestParam(required = false, defaultValue = "Chennai")
            String location,

            @RequestParam(defaultValue = "10")
            double radius) {

        CategoryPageResponse response =
                userService.getCategoryEvents(
                        categoryName,
                        subCategoryName,
                        userId,
                        latitude,
                        longitude,
                        location,
                        radius
                );

        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/diningevent/{Id}")
    public ResponseEntity<?> getDiningEvent(@PathVariable String Id) {

        DiningEventResponse event=userService.getDiningEvent(Id);

        return ResponseEntity.ok(event);
    }

   @GetMapping("/dining/{eventId}/hours")
public ResponseEntity<List<Map<String, Object>>> getDiningHours(
        @PathVariable String eventId) {

    return ResponseEntity.ok(
            userService.getDiningHoursByEventId(eventId)
    );
}
    
    
    @PostMapping("/booking/dining")
    public ResponseEntity<DiningBookingResponse> bookingDining(
            @RequestBody DiningBookingRequest request) {

        DiningBookingResponse response =
                userService.bookingDining(
                        request.getUserId(),
                        request.getId(),
                        request);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/dining/{eventId}/availability")
    public ResponseEntity<?> getDiningAvailability(
            @PathVariable String eventId,
            @RequestParam(required = false) String bookingDate,
            @RequestParam int numberOfGuests,
            @RequestParam(required = false) String zoneName,
            @RequestParam(required = false) String slotId) {

        DiningAvailabilityResponse response =
                userService.getDiningAvailability(
                        eventId,
                        bookingDate,
                        zoneName,
                        numberOfGuests,
                        slotId);

        return ResponseEntity.ok(response);
    }
    
    @PatchMapping("/booking/dining/cancel")
    public ResponseEntity<DiningBookingResponse> cancelDiningBooking(
            @RequestParam String bookingId,
            @RequestParam String userId) {

        DiningBookingResponse response =
                userService.cancelDiningBooking(bookingId, userId);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/booking/dining/vendor/{vendorId}")
    public ResponseEntity<List<Map<String, Object>>> getDiningBookingsByVendor(
            @PathVariable String vendorId) {

        return ResponseEntity.ok(userService.getDiningBookingsByVendor(vendorId));
    }
    
   
    
    
    
    
  
    
}