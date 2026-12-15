package app.util;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;


import app.entity.Event;



@Component
public class GetNearByEvents {

   
    
    @Autowired
    private CommonEventUtil commonEventUtil;

    public List<Event> getNearbyEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        List<Event> events = commonEventUtil.getActiveEvents().stream()
                .filter(CommonEventUtil::isPermanentOrFuture)
                .toList();

        List<Event> nearbyEvents = new ArrayList<>();

     // 1. Latitude and longitude
        if (latitude != null && longitude != null) {

            for (Event event : events) {
                if (event.getLatitude() == null || event.getLongitude() == null) {
                    continue;
                }

                double distance =
                        DistanceCalculator.calculateDistance(
                                latitude,
                                longitude,
                                event.getLatitude(),
                                event.getLongitude()
                        );

                if (distance <= radius) {
                    nearbyEvents.add(event);
                }
            }

            // Fallback: If no events found within radius, fallback to location text match or all city events
            if (nearbyEvents.isEmpty() && location != null && !location.trim().isEmpty()) {
                for (Event event : events) {
                    if (event.getEventLocation() != null
                            && event.getEventLocation()
                                    .toLowerCase()
                                    .contains(location.trim().toLowerCase())) {
                        nearbyEvents.add(event);
                    }
                }
            }

            if (nearbyEvents.isEmpty()) {
                return nearbyEvents;
            }
        }

        // 2. Selected Location
        else if (location != null
                && !location.trim().isEmpty()) {

            for (Event event : events) {

                if (event.getEventLocation() != null
                        && event.getEventLocation()
                                .toLowerCase()
                                .contains(location.trim().toLowerCase())) {

                    nearbyEvents.add(event);
                }
            }
        }
        else {
            return events;
        }

//        // 3. User's Saved Location
//        else {
//
//            User user = userDao.getUserById(userId);
//
//            if (user == null) {
//                throw new UserIdNotFoundException(
//                        "User not found"
//                );
//            }
//
//            String userLocation = user.getUserLocation();
//
//            if (userLocation == null
//                    || userLocation.trim().isEmpty()) {
//                return nearbyEvents;
//            }
//
//            for (Event event : events) {
//
//                if (event.getEventLocation() != null
//                        && event.getEventLocation()
//                                .toLowerCase()
//                                .contains(userLocation.trim().toLowerCase())) {
//
//                    nearbyEvents.add(event);
//                }
//            }
//        }
//
        return nearbyEvents;
   }
}


