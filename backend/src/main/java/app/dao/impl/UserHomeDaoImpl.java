package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.UserHomeDao;
import app.entity.Event;
import app.util.GetNearByEvents;
import app.util.GetPopularityEvents;
import app.util.GetUpcomingEvents;
import app.util.RecommendedEvents;
import app.util.WeekEndEvents;

@Repository
public class UserHomeDaoImpl implements UserHomeDao {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Utility classes
    @Autowired
    private GetNearByEvents getNearEvents;

    @Autowired
    private GetPopularityEvents getPopularityEvents;

    @Autowired
    private WeekEndEvents weekEndEvents;

    @Autowired
    private GetUpcomingEvents upcomingEventsUtil;

    @Autowired
    private RecommendedEvents recommendedEvents;

    // Nearby events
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

    // Upcoming events
    @Override
    public List<Event> getUpcomingEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        return upcomingEventsUtil.getUpcomingEvents(
                userId,
                latitude,
                longitude,
                location,
                radius);
    }

    // Popularity events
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

    // Weekend events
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

   

    // Recommended events
    @Override
    public List<Event> getRecommendedEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        return recommendedEvents.getRecommendedEvents(
                userId,
                latitude,
                longitude,
                location,
                radius);
    }
}
