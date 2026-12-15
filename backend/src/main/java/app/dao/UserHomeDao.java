
package app.dao;

import java.util.List;

import app.entity.Event;

public interface UserHomeDao {

    List<Event> getAllEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius);

    List<Event> getUpcomingEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius);

    List<Event> TopPopularityEvent(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius);

    List<Event> weekEndEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius);


    List<Event> getRecommendedEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius);
}

