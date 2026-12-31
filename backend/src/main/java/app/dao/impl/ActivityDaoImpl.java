package app.dao.impl;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Types;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.SqlParameterValue;
import org.springframework.stereotype.Repository;

import app.dao.ActivityDao;
import app.entity.Activity;
import app.mapper.ActivityRowMapper;

@Repository
public class ActivityDaoImpl implements ActivityDao, InitializingBean {

    private final JdbcTemplate jdbcTemplate;
    private final ActivityRowMapper activityRowMapper;

    @Value("${activity.getAll}")
    private String getAllQuery;

    @Value("${activity.getById}")
    private String getByIdQuery;

    @Value("${activity.search}")
    private String searchQuery;

    @Value("${activity.filterByCategory}")
    private String filterByCategoryQuery;

    @Value("${activity.getCategories}")
    private String getCategoriesQuery;

    @Value("${activity.filter}")
    private String filterQuery;

    @Value("${activity.filterByDateRange}")
    private String filterByDateRangeQuery;

    @Value("${activity.filterByMaxDistance}")
    private String filterByMaxDistanceQuery;

    @Value("${activity.filterByTag}")
    private String filterByTagQuery;

    @Value("${activity.resetZeroRatings}")
    private String resetZeroRatingsQuery;

    public ActivityDaoImpl(JdbcTemplate jdbcTemplate, ActivityRowMapper activityRowMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.activityRowMapper = activityRowMapper;
    }

    @Override
    public void afterPropertiesSet() {
        try {
            jdbcTemplate.update(resetZeroRatingsQuery);
        } catch (Exception ignored) {
        }
    }

    @Override
    public List<Activity> findAll() {
        return jdbcTemplate.query(getAllQuery, activityRowMapper);
    }

    @Override
    public Optional<Activity> findById(String id) {
        return jdbcTemplate.query(getByIdQuery, activityRowMapper, id)
                .stream()
                .findFirst();
    }

    @Override
    public List<Activity> search(String keyword) {
        String pattern = "%" + keyword.toLowerCase(Locale.ROOT) + "%";
        return jdbcTemplate.query(searchQuery, activityRowMapper, pattern);
    }

    @Override
    public List<Activity> findByCategory(String category) {
        return jdbcTemplate.query(filterByCategoryQuery, activityRowMapper, category);
    }

    @Override
    public List<String> findAllCategories() {
        return jdbcTemplate.queryForList(getCategoriesQuery, String.class);
    }

    @Override
    public List<Activity> findByFilters(String location, BigDecimal maxPrice, LocalDate date) {
        SqlParameterValue locParam = new SqlParameterValue(Types.VARCHAR, location);
        SqlParameterValue priceParam = new SqlParameterValue(Types.DECIMAL, maxPrice);
        SqlParameterValue dateParam = new SqlParameterValue(
                Types.DATE,
                date != null ? Date.valueOf(date) : null
        );
        return jdbcTemplate.query(
                filterQuery,
                activityRowMapper,
                locParam,
                locParam,
                priceParam,
                priceParam,
                dateParam,
                dateParam
        );
    }

    @Override
    public List<Activity> findByDateRange(LocalDate startDate, LocalDate endDate) {
        return jdbcTemplate.query(
                filterByDateRangeQuery,
                activityRowMapper,
                Date.valueOf(startDate),
                Date.valueOf(endDate)
        );
    }

    @Override
    public List<Activity> findByMaxDistance(BigDecimal distance) {
        return jdbcTemplate.query(filterByMaxDistanceQuery, activityRowMapper, distance);
    }

    @Override
    public List<Activity> findByTag(String tag) {
        String pattern = "%" + tag.toLowerCase(Locale.ROOT) + "%";
        return jdbcTemplate.query(filterByTagQuery, activityRowMapper, pattern);
    }
}

