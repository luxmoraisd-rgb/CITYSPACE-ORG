package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;


import app.entity.RestaurantDetails;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

@Component
public class RestaurantDetailsRowMapper implements RowMapper<RestaurantDetails> {

    @Autowired
    private ObjectMapper objectMapper;

    @Override
    public RestaurantDetails mapRow(ResultSet rs, int rowNum)
            throws SQLException {

        RestaurantDetails restaurant = new RestaurantDetails();

        restaurant.setDetailsId(rs.getString("details_id"));
        restaurant.setId(rs.getString("id"));

        restaurant.setCuisine(
                readJsonList(rs.getString("cuisine"))
        );

        restaurant.setFacilities(
                readJsonList(rs.getString("facilities"))
        );

        restaurant.setMenuImages(
                readJsonList(rs.getString("menu_images"))
        );

        if (rs.getTimestamp("created_at") != null) {
            restaurant.setCreatedAt(
                    rs.getTimestamp("created_at").toLocalDateTime()
            );
        }

        restaurant.setCreatedBy(rs.getString("created_by"));

        if (rs.getTimestamp("updated_at") != null) {
            restaurant.setUpdatedAt(
                    rs.getTimestamp("updated_at").toLocalDateTime()
            );
        }

        restaurant.setUpdatedBy(rs.getString("updated_by"));

        return restaurant;
    }

    private List<String> readJsonList(String json) throws SQLException {
        if (json == null || json.isBlank()) {
            return List.of();
        }

        try {
            return objectMapper.readValue(
                    json,
                    new TypeReference<List<String>>() {}
            );
        } catch (Exception e) {
            throw new SQLException("Failed to parse JSON list from database", e);
        }
    }
}
