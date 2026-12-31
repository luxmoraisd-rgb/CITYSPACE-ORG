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

    @Value("${sportsCategory.getAllFallback}")
    private String getAllFallbackQuery;

    @Value("${sportsCategory.getFromVenues}")
    private String getFromVenuesQuery;

    @Value("${sportsCategory.getByIdFallback}")
    private String getByIdFallbackQuery;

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
                result = jdbcTemplate.query(getAllFallbackQuery, rowMapper);
            } catch (Exception ignored) {}
        }

        if (result == null || result.isEmpty()) {
            try {
                List<SportsCategoryResponseDto> fromVenues = jdbcTemplate.query(
                    getFromVenuesQuery,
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
                return jdbcTemplate.queryForObject(getByIdFallbackQuery, rowMapper, id);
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