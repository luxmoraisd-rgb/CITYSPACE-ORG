package app.Service.impl;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import app.dao.impl.UserHomeDaoImpl;
import app.dto.EventResponse;
import app.dto.HomeResponse;
import app.dto.UpcomingEventResponse;
import app.entity.Event;
import app.mapper.EventResponseMapper;
import app.mapper.UpcomingEventMapper;
import app.Service.UserHomeService;
import app.util.OverallEvents;
import app.util.RatingCalculation;

@Service
public class UserHomeServiceImpl implements UserHomeService {

    @Autowired
    private UserHomeDaoImpl userDao;

    @Autowired
    private EventResponseMapper eventResponseMapper;

    @Autowired
    private UpcomingEventMapper upcomingEventMapper;

    @Autowired
    private RatingCalculation ratingCalculation;

    @Autowired
    private OverallEvents overallEvents;

    @Override
    public HomeResponse getHomeEvents(
            String userId,
            Double latitude,
            Double longitude,
            String location,
            double radius) {

        // 1. Overall events
        List<Event> overallEventList =
                userDao.getAllEvents(
                        userId,
                        latitude,
                        longitude,
                        location,
                        radius
                );

        // Mix events from different categories
        overallEventList =
                overallEvents.mixEvents(overallEventList);

        // Calculate overall event ratings
        Map<String, Double> overallRatings =
                ratingCalculation.calculateEventRatings(
                        overallEventList
                );

        // Convert overall events to response DTO
        List<EventResponse> overallEvents =
                overallEventList.isEmpty()
                        ? List.of()
                        : eventResponseMapper.eventResponse(
                                overallEventList,
                                overallRatings
                        );

        // 2. Popular events
        List<Event> popularEventList =
                userDao.TopPopularityEvent(
                        userId,
                        latitude,
                        longitude,
                        location,
                        radius
                );

        Map<String, Double> popularRatings =
                ratingCalculation.calculateEventRatings(
                        popularEventList
                );

        List<EventResponse> popularEvents =
                popularEventList.isEmpty()
                        ? List.of()
                        : eventResponseMapper.eventResponse(
                                popularEventList,
                                popularRatings
                        );

        // 3. Upcoming events
        List<Event> upcomingEventList =
                userDao.getUpcomingEvents(
                        userId,
                        latitude,
                        longitude,
                        location,
                        radius
                );

        Map<String, Double> upcomingRatings =
                ratingCalculation.calculateEventRatings(
                        upcomingEventList
                );

        List<UpcomingEventResponse> upcomingEvents =
                upcomingEventList.isEmpty()
                        ? List.of()
                        : upcomingEventMapper
                                .eventResponseUpcomingEvents(
                                        upcomingEventList,
                                        upcomingRatings
                                );

        // 4. Weekend events
        List<Event> weekendEventList =
                userDao.weekEndEvents(
                        userId,
                        latitude,
                        longitude,
                        location,
                        radius
                );

        Map<String, Double> weekendRatings =
                ratingCalculation.calculateEventRatings(
                        weekendEventList
                );

        List<EventResponse> weekendEvents =
                weekendEventList.isEmpty()
                        ? List.of()
                        : eventResponseMapper.eventResponse(
                                weekendEventList,
                                weekendRatings
                        );

        // 5. Recommended events
        List<Event> recommendedEventList =
                userDao.getRecommendedEvents(
                        userId,
                        latitude,
                        longitude,
                        location,
                        radius
                );

        Map<String, Double> recommendedRatings =
                ratingCalculation.calculateEventRatings(
                        recommendedEventList
                );

        List<EventResponse> recommendedEvents =
                recommendedEventList.isEmpty()
                        ? List.of()
                        : eventResponseMapper.eventResponse(
                                recommendedEventList,
                                recommendedRatings
                        );

        // Return Home Page response
        return new HomeResponse(
                overallEvents,
                popularEvents,
                upcomingEvents,
                weekendEvents,
                recommendedEvents
        );
    }
}




	
   

