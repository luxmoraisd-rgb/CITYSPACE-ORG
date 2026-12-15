package app.Service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import app.dao.EventDao;
import app.dto.CategoryResponse;
import app.entity.Category;
import app.entity.Event;

class EventCategoryLocationTest {

    private EventDao eventDao;
    private Object eventService;

    @BeforeEach
    void setUp() throws Exception {
        eventDao = mock(EventDao.class);
        eventService = Class.forName("app.Service.impl.EventServiceimpl")
                .getConstructor(EventDao.class)
                .newInstance(eventDao);
    }

    @SuppressWarnings("unchecked")
    private List<CategoryResponse> invokeGetEventCategories(
            Double lat, Double lng, double radiusKm, String location) throws Exception {
        Method method = eventService.getClass().getMethod(
                "getEventCategories", Double.class, Double.class, double.class, String.class);
        try {
            return (List<CategoryResponse>) method.invoke(eventService, lat, lng, radiusKm, location);
        } catch (InvocationTargetException ex) {
            if (ex.getCause() instanceof RuntimeException runtimeEx) {
                throw runtimeEx;
            }
            throw ex;
        }
    }

    private static Category category(String id, String name, String location, String image) {
        Category cat = new Category();
        cat.setCategoryId(id);
        cat.setParentCategory("events");
        cat.setCategoryName(name);
        cat.setLocation(location);
        cat.setCategoryImage(image);
        cat.setStatus("ACTIVE");
        return cat;
    }

    private static Event event(
            String id,
            String name,
            String categoryId,
            String categoryName,
            String location,
            Double lat,
            Double lng) {
        Event ev = new Event();
        ev.setId(id);
        ev.setEventId(id);
        ev.setEventName(name);
        ev.setCategoryId(categoryId);
        ev.setCategoryName(categoryName);
        ev.setEventLocation(location);
        ev.setEventDate(LocalDate.now().plusDays(5).toString());
        ev.setLatitude(lat);
        ev.setLongitude(lng);
        return ev;
    }

    @Test
    void filtersEventCategoriesStrictlyBySelectedLocationAndDeduplicatesImages() throws Exception {
        List<Category> categories = List.of(
                category("CAT-1", "Singer", "T. Nagar, Chennai, Tamil Nadu", ""),
                category("CAT-2", "Singer", "Adyar, Chennai", "singer-chennai.jpg"),
                category("CAT-3", "Sports", "Bengaluru", "sports-blr.jpg"),
                category("CAT-4", "Comedy", "Coimbatore", "comedy-cbe.jpg"),
                category("CAT-5", "Theatre", null, "theatre.jpg")
        );
        when(eventDao.getEventCategories()).thenReturn(categories);
        when(eventDao.getAllEvents()).thenReturn(List.of());

        List<CategoryResponse> chennai = invokeGetEventCategories(13.0827, 80.2707, 10.0, "Chennai");
        assertEquals(1, chennai.size());
        assertEquals("Singer", chennai.get(0).getCategoryName());
        assertEquals("singer-chennai.jpg", chennai.get(0).getCategoryImage());

        List<CategoryResponse> bangalore = invokeGetEventCategories(13.0827, 80.2707, 10.0, "Bangalore");
        assertEquals(1, bangalore.size());
        assertEquals("Sports", bangalore.get(0).getCategoryName());

        List<CategoryResponse> coimbatore = invokeGetEventCategories(null, null, 10.0, "RS Puram, Coimbatore");
        assertEquals(1, coimbatore.size());
        assertEquals("Comedy", coimbatore.get(0).getCategoryName());

        List<CategoryResponse> madurai = invokeGetEventCategories(null, null, 10.0, "Madurai");
        assertTrue(madurai.isEmpty());
    }

    @Test
    void includesUnassignedLocationCategoryOnlyWhenActiveEventExistsInSelectedCity() throws Exception {
        List<Category> categories = List.of(
                category("CAT-1", "Singer", null, "singer.jpg"),
                category("CAT-2", "Sports", null, "sports.jpg")
        );
        List<Event> events = List.of(
                event("EVT-1", "Anirudh Live", "CAT-1", "Singer", "Velachery, Chennai", 12.9815, 80.2180),
                event("EVT-2", "City Marathon", "CAT-2", "Sports", "Indiranagar, Bengaluru", 12.9784, 77.6408)
        );
        when(eventDao.getEventCategories()).thenReturn(categories);
        when(eventDao.getAllEvents()).thenReturn(events);

        List<CategoryResponse> chennai = invokeGetEventCategories(null, null, 10.0, "Chennai");
        assertEquals(1, chennai.size());
        assertEquals("Singer", chennai.get(0).getCategoryName());
        assertEquals("singer.jpg", chennai.get(0).getCategoryImage());

        List<CategoryResponse> bengaluru = invokeGetEventCategories(null, null, 10.0, "Bengaluru");
        assertEquals(1, bengaluru.size());
        assertEquals("Sports", bengaluru.get(0).getCategoryName());
    }

    @Test
    void filtersByCoordinatesWhenLocationNameIsMissingOrCurrentLocation() throws Exception {
        List<Category> categories = List.of(
                category("CAT-1", "Singer", "Chennai", "singer.jpg"),
                category("CAT-2", "Sports", "Bengaluru", "sports.jpg")
        );
        List<Event> events = List.of(
                event("EVT-1", "Marina Concert", "CAT-1", "Singer", "Chennai", 13.0827, 80.2707),
                event("EVT-2", "Bengaluru Cup", "CAT-2", "Sports", "Bengaluru", 12.9716, 77.5946)
        );
        when(eventDao.getEventCategories()).thenReturn(categories);
        when(eventDao.getAllEvents()).thenReturn(events);

        List<CategoryResponse> nearbyChennai = invokeGetEventCategories(
                13.0827, 80.2707, 20.0, "Current location");
        assertEquals(1, nearbyChennai.size());
        assertEquals("Singer", nearbyChennai.get(0).getCategoryName());

        List<CategoryResponse> allCities = invokeGetEventCategories(
                null, null, 10.0, "All Cities");
        assertEquals(2, allCities.size());
    }

    @Test
    @SuppressWarnings("unchecked")
    void validatesCoordinatesAndDelegatesFromController() throws Exception {
        assertThrows(IllegalArgumentException.class,
                () -> invokeGetEventCategories(13.0827, null, 10.0, null));
        assertThrows(IllegalArgumentException.class,
                () -> invokeGetEventCategories(95.0, 80.0, 10.0, null));
        assertThrows(IllegalArgumentException.class,
                () -> invokeGetEventCategories(13.0, 80.0, 0.0, null));

        when(eventDao.getEventCategories()).thenReturn(List.of(
                category("CAT-1", "Singer", "Chennai", "singer.jpg"),
                category("CAT-2", "Sports", "Mumbai", "sports.jpg")
        ));
        when(eventDao.getAllEvents()).thenReturn(List.of());

        Class<?> eventServiceInterface = Class.forName("app.Service.EventService");
        Class<?> controllerClass = Class.forName("app.Controller.Eventcontroller");
        Object controller = controllerClass
                .getConstructor(eventServiceInterface, JdbcTemplate.class)
                .newInstance(eventService, mock(JdbcTemplate.class));
        Method endpoint = controllerClass.getMethod(
                "getEventCategories", Double.class, Double.class, String.class, double.class);
        List<CategoryResponse> response = (List<CategoryResponse>) endpoint.invoke(
                controller, null, null, "Chennai", 10.0);
        assertEquals(1, response.size());
        assertEquals("Singer", response.get(0).getCategoryName());
    }
}
