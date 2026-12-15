package app.mapper;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Component;

import app.dto.AboutResponse;
import app.dto.DiningEventResponse;
import app.dto.LocationResponse;
import app.dto.OfferResponse;
import app.dto.ReviewResponse;
import app.entity.Event;
import app.entity.RestaurantDetails;
import app.entity.Offer;
import app.entity.Review;
import app.util.LocationUtil;

@Component
public class DiningEventResponseMapper {

    public DiningEventResponse eventDiningResponse(
            Event event,
            List<Offer> offers,
            List<Review> reviews,
            RestaurantDetails restaurantDetails,
            double averageRating) {
        return eventDiningResponse(
                event,
                offers,
                reviews,
                restaurantDetails,
                averageRating,
                List.of()
        );
    }

    public DiningEventResponse eventDiningResponse(
            Event event,
            List<Offer> offers,
            List<Review> reviews,
            RestaurantDetails restaurantDetails,
            double averageRating,
            List<String> seatingAreas) {

        DiningEventResponse response = new DiningEventResponse();

        // 1. Event details
        response.setEventName(event.getEventName());

        response.setEventLocation(
                LocationUtil.getLocality(event.getEventLocation())
        );

        response.setLatitude(event.getLatitude());
        response.setLongitude(event.getLongitude());
        response.setRating(averageRating);
        response.setEventPrice(event.getEventPrice());
        response.setEventDescription(event.getEventDescription());
        response.setEventTime(event.getEventTime());

        response.setEventImages(
                event.getEventImages() != null
                        ? event.getEventImages()
                        : List.of()
        );

        response.setSeatingAreas(
                seatingAreas != null
                        ? seatingAreas
                        : List.of()
        );

        // 2. Offers
        response.setOffers(
                offers == null
                        ? List.of()
                        : offers.stream()
                                .map(this::mapOffer)
                                .toList()
        );

        // 3. Restaurant menu images
        response.setMenuImages(
                restaurantDetails != null
                        && restaurantDetails.getMenuImages() != null
                        ? restaurantDetails.getMenuImages()
                        : List.of()
        );

        // 4. Customer reviews
        response.setReviews(
                reviews == null
                        ? List.of()
                        : reviews.stream()
                                .map(this::mapReview)
                                .toList()
        );

        // 5. Restaurant about information
        response.setAbout(mapAbout(restaurantDetails));

        // 6. Location details
        LocationResponse location = new LocationResponse();

        location.setAddress(event.getEventLocation());
        location.setLatitude(event.getLatitude());
        location.setLongitude(event.getLongitude());
        location.setPhoneNo(event.getPhoneNo());

        response.setLocation(location);

        return response;
    }

    // Map offer details and validity
    private OfferResponse mapOffer(Offer offer) {

        OfferResponse dto = new OfferResponse();

        dto.setOfferId(offer.getOfferId());
        dto.setOfferTitle(offer.getOfferTitle());
        dto.setOfferDescription(offer.getOfferDescription());

        if (offer.getStartDate() == null
                || offer.getEndDate() == null) {
            return dto;
        }

        String startTime = offer.getStartTime() != null
                ? offer.getStartTime().format(
                        DateTimeFormatter.ofPattern(
                                "h:mm a", Locale.ENGLISH
                        )
                )
                : "12:00 AM";

        String endTime = offer.getEndTime() != null
                ? offer.getEndTime().format(
                        DateTimeFormatter.ofPattern(
                                "h:mm a", Locale.ENGLISH
                        )
                )
                : "11:59 PM";

        LocalDateTime start = LocalDateTime.of(
                offer.getStartDate(),
                offer.getStartTime() != null
                        ? offer.getStartTime()
                        : java.time.LocalTime.MIDNIGHT
        );

        LocalDateTime end = LocalDateTime.of(
                offer.getEndDate(),
                offer.getEndTime() != null
                        ? offer.getEndTime()
                        : java.time.LocalTime.of(23, 59)
        );

        String validity =
                start.toLocalDate().format(
                        DateTimeFormatter.ofPattern(
                                "d MMM yyyy", Locale.ENGLISH
                        )
                )
                + ", " + startTime
                + " - "
                + end.toLocalDate().format(
                        DateTimeFormatter.ofPattern(
                                "d MMM yyyy", Locale.ENGLISH
                        )
                )
                + ", " + endTime;

        dto.setValidity(validity);

        return dto;
    }

    // Map customer review
    private ReviewResponse mapReview(Review review) {

        ReviewResponse dto = new ReviewResponse();

        dto.setUserName(review.getUserName());
        dto.setRating(review.getRating());
        dto.setReview(review.getReviewComment());
        dto.setCreatedAt(review.getCreatedAt());

        return dto;
    }

    // Map restaurant information
    private AboutResponse mapAbout(
            RestaurantDetails restaurantDetails) {

        AboutResponse about = new AboutResponse();

        if (restaurantDetails == null) {
            about.setCuisine(List.of());
            about.setFacilities(List.of());
            return about;
        }

        about.setCuisine(
                restaurantDetails.getCuisine() != null
                        ? restaurantDetails.getCuisine()
                        : List.of()
        );

        about.setFacilities(
                restaurantDetails.getFacilities() != null
                        ? restaurantDetails.getFacilities()
                        : List.of()
        );

        return about;
    }
}

