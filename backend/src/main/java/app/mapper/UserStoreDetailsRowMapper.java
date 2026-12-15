package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import app.dto.RatingSummary;
import app.dto.StoreDetailsResponse;

@Component
public class UserStoreDetailsRowMapper
                implements RowMapper<StoreDetailsResponse> {

        @Autowired
        private ObjectMapper objectMapper;

        @Override
        public StoreDetailsResponse mapRow(
                        ResultSet rs,
                        int rowNum) throws SQLException {

                StoreDetailsResponse response = new StoreDetailsResponse();

                // =========================
                // Store Details
                // =========================

                response.setStoreId(
                                rs.getString("event_id"));

                response.setVendorId(
                                rs.getString("vendor_id"));

                response.setStoreName(
                                rs.getString("event_name"));

                response.setStoreLogo(
                                rs.getString("event_image"));

                response.setStoreLocation(
                                rs.getString("event_location"));

                response.setEventDescription(
                                rs.getString("event_description"));

                // Store category from store_details table
                response.setStoreCategory(
                                rs.getString("store_category"));

                // =========================
                // Catalogue
                // =========================

                // Catalogue is stored as JSON in store_details.
                // Supports either JSON URL string arrays or JSON object arrays.

                String catalogueJson = rs.getString("catalogue");

                if (catalogueJson != null && !catalogueJson.isBlank()) {

                        try {

                                List<Object> rawItems = objectMapper.readValue(
                                                catalogueJson,
                                                new TypeReference<List<Object>>() {
                                                });

                                List<Map<String, Object>> catalogue = new ArrayList<>();

                                for (Object item : rawItems) {
                                        if (item instanceof Map<?, ?> rawMap) {
                                                Map<String, Object> entry = new LinkedHashMap<>();
                                                rawMap.forEach((k, v) -> entry.put(String.valueOf(k), v));
                                                catalogue.add(entry);
                                        } else if (item instanceof String url && !url.isBlank()) {
                                                Map<String, Object> entry = new LinkedHashMap<>();
                                                entry.put("image", url);
                                                entry.put("url", url);
                                                catalogue.add(entry);
                                        }
                                }

                                response.setEventCatalogue(catalogue);

                        } catch (Exception e) {

                                throw new SQLException(
                                                "Failed to parse catalogue JSON",
                                                e);
                        }

                } else {

                        response.setEventCatalogue(
                                        Collections.emptyList());
                }

                List<String> eventImagesList = new ArrayList<>();
                try {
                        String eventImagesJson = rs.getString("event_images_json");
                        if (eventImagesJson != null && !eventImagesJson.isBlank()) {
                                List<String> parsed = objectMapper.readValue(
                                                eventImagesJson,
                                                new TypeReference<List<String>>() {
                                                });
                                for (String img : parsed) {
                                        if (img != null && !img.isBlank()) {
                                                eventImagesList.add(img);
                                        }
                                }
                        }
                } catch (Exception ignored) {
                }
                response.setEventImages(eventImagesList);

                // =========================
                // Offer
                // =========================

                response.setOffer(
                                rs.getString("offer_text"));

                // =========================
                // Rating Summary
                // =========================

                RatingSummary ratingSummary = new RatingSummary();

                ratingSummary.setAverageRating(
                                rs.getDouble("average_rating"));

                ratingSummary.setTotalReviews(
                                rs.getInt("total_reviews"));

                ratingSummary.setFiveStarCount(
                                rs.getInt("five_star_count"));

                ratingSummary.setFourStarCount(
                                rs.getInt("four_star_count"));

                ratingSummary.setThreeStarCount(
                                rs.getInt("three_star_count"));

                ratingSummary.setTwoStarCount(
                                rs.getInt("two_star_count"));

                ratingSummary.setOneStarCount(
                                rs.getInt("one_star_count"));

                response.setRatingSummary(ratingSummary);

                // =========================
                // Return Response
                // =========================

                return response;
        }
}