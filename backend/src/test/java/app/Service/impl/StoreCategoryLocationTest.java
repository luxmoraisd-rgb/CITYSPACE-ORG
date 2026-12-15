package app.Service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.List;

import org.junit.jupiter.api.Test;

import app.dao.UserDao;
import app.dto.StoreCategoryResponse;
import app.entity.StoreCategory;

class StoreCategoryLocationTest {

    private static StoreCategory category(String id, String name, String location, String image) {
        StoreCategory cat = new StoreCategory();
        cat.setCategoryId(id);
        cat.setCategoryName(name);
        cat.setLocation(location);
        cat.setImage(image);
        cat.setStatus("ACTIVE");
        return cat;
    }

    @SuppressWarnings("unchecked")
    private List<StoreCategoryResponse> invokeGetNearbyStoreCategories(
            Object userService, Double lat, Double lng, double radius, String location) throws Exception {
        Method method = userService.getClass().getMethod(
                "getNearbyStoreCategories", Double.class, Double.class, double.class, String.class);
        return (List<StoreCategoryResponse>) method.invoke(userService, lat, lng, radius, location);
    }

    @Test
    void filtersCategoriesStrictlyBySelectedLocationEvenWithCoordinates() throws Exception {
        UserDao userDao = mock(UserDao.class);
        Object userService = Class.forName("app.Service.impl.UserServiceImpl")
                .getDeclaredConstructor().newInstance();
        Field daoField = userService.getClass().getDeclaredField("userDao");
        daoField.setAccessible(true);
        daoField.set(userService, userDao);

        List<StoreCategory> all = List.of(
                category("CAT-1", "Jewellery", "T. Nagar, Chennai, Tamil Nadu", "img1"),
                category("CAT-2", "Electronics", "Chennai", ""),
                category("CAT-3", "Electronics", "Adyar, Chennai", "img2"),
                category("CAT-4", "Sneakers", "Coimbatore", "img3"),
                category("CAT-5", "Hockey", null, "img4"),
                category("CAT-6", "Watches", "Bengaluru", "img5")
        );
        when(userDao.getAllStoreCategories()).thenReturn(all);

        List<StoreCategoryResponse> chennaiCategories = invokeGetNearbyStoreCategories(
                userService, 13.0827, 80.2707, 10.0, "Chennai");

        assertEquals(2, chennaiCategories.size());
        assertEquals("Jewellery", chennaiCategories.get(0).getCategoryName());
        assertEquals("Electronics", chennaiCategories.get(1).getCategoryName());
        assertEquals("img2", chennaiCategories.get(1).getImage());

        List<StoreCategoryResponse> coimbatoreCategories = invokeGetNearbyStoreCategories(
                userService, 13.0827, 80.2707, 10.0, "Coimbatore");

        assertEquals(1, coimbatoreCategories.size());
        assertEquals("Sneakers", coimbatoreCategories.get(0).getCategoryName());

        List<StoreCategoryResponse> bangaloreCategories = invokeGetNearbyStoreCategories(
                userService, 13.0827, 80.2707, 10.0, "Bangalore");

        assertEquals(1, bangaloreCategories.size());
        assertEquals("Watches", bangaloreCategories.get(0).getCategoryName());

        List<StoreCategoryResponse> maduraiCategories = invokeGetNearbyStoreCategories(
                userService, 13.0827, 80.2707, 10.0, "Madurai");

        assertTrue(maduraiCategories.isEmpty());
    }
}
