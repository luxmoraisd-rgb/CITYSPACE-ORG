package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.SportsCategoryDao;
import app.dto.SportsCategoryRequestDto;
import app.dto.SportsCategoryResponseDto;
import app.mapper.SportsCategoryRowMapper;

@Repository
public class SportsCategoryDaoImpl implements SportsCategoryDao {

    private final JdbcTemplate jdbcTemplate;
    private final SportsCategoryRowMapper rowMapper;

    @Value("${sportsCategory.getAll}")
    private String getAllQuery;

    @Value("${sportsCategory.getById}")
    private String getByIdQuery;

    @Value("${sportsCategory.create}")
    private String createQuery;

    @Value("${sportsCategory.update}")
    private String updateQuery;

    @Value("${sportsCategory.delete}")
    private String deleteQuery;

    public SportsCategoryDaoImpl(
            JdbcTemplate jdbcTemplate,
            SportsCategoryRowMapper rowMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.rowMapper = rowMapper;
    }

    @Override
    public List<SportsCategoryResponseDto> getAllCategories() {
        List<SportsCategoryResponseDto> result = null;
        try {
            result = jdbcTemplate.query(getAllQuery, rowMapper);
        } catch (Exception e) {
            try {
                result = jdbcTemplate.query("SELECT * FROM sports_category ORDER BY 1 ASC", rowMapper);
            } catch (Exception ignored) {}
        }

        if (result == null || result.isEmpty()) {
            try {
                List<SportsCategoryResponseDto> fromVenues = jdbcTemplate.query(
                    "SELECT DISTINCT category AS category_name, MIN(id) AS id, MIN(image_url) AS image_url, 1 AS is_active, NOW() AS created_at FROM play_venue WHERE category IS NOT NULL AND TRIM(category) <> '' GROUP BY category ORDER BY category ASC",
                    rowMapper
                );
                if (fromVenues != null && !fromVenues.isEmpty()) {
                    return fromVenues;
                }
            } catch (Exception ignored) {}
        }

        return result != null ? result : List.of();
    }

    @Override
    public SportsCategoryResponseDto getCategoryById(String id) {
        try {
            return jdbcTemplate.queryForObject(
                    getByIdQuery, rowMapper, id);
        } catch (Exception e) {
            try {
                return jdbcTemplate.queryForObject("SELECT * FROM sports_category WHERE id = ?", rowMapper, id);
            } catch (Exception ignored) {
                return null;
            }
        }
    }

    @Override
    public SportsCategoryResponseDto createCategory(
            String id, SportsCategoryRequestDto request) {

        jdbcTemplate.update(
                createQuery,
                id,
                request.getCategoryName(),
                request.getImageUrl(),
                request.getIsActive() != null
                        ? request.getIsActive() : true
        );

        return getCategoryById(id);
    }

    @Override
    public SportsCategoryResponseDto updateCategory(
            String id, SportsCategoryRequestDto request) {

        jdbcTemplate.update(
                updateQuery,
                request.getCategoryName(),
                request.getImageUrl(),
                request.getIsActive(),
                id
        );

        return getCategoryById(id);
    }

    @Override
    public void deleteCategory(String id) {
        jdbcTemplate.update(deleteQuery, id);
    }
}