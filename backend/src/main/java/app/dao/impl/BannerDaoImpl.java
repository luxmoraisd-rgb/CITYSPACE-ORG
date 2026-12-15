package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.BannerDao;
import app.entity.Banner;
import app.mapper.BannerRowMapper;

@Repository
public class BannerDaoImpl implements BannerDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${banner.getAll}")
    private String getAllQuery;

    @Value("${banner.getById}")
    private String getByIdQuery;

    @Value("${banner.save}")
    private String saveQuery;

    @Value("${banner.update}")
    private String updateQuery;

    @Value("${banner.delete}")
    private String deleteQuery;

    public BannerDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // Get all banners
    @Override
    public List<Banner> getAll() {

        return jdbcTemplate.query(
                getAllQuery,
                new BannerRowMapper()
        );
    }

    // Get banner by ID
    @Override
    public Banner getById(String id) {

        List<Banner> banners = jdbcTemplate.query(
                getByIdQuery,
                new BannerRowMapper(),
                id
        );

        return banners.isEmpty() ? null : banners.get(0);
    }

    // Save banner
    @Override
    public int save(Banner banner) {

        return jdbcTemplate.update(
                saveQuery,
                banner.getId(),
                banner.getTitle(),
                banner.getDescription(),
                banner.getImageUrl(),
                banner.getLink(),
                banner.getActive(),
                banner.getDisplayOrder()
        );
    }

    // Update banner
    @Override
    public int update(Banner banner) {

        return jdbcTemplate.update(
                updateQuery,
                banner.getTitle(),
                banner.getDescription(),
                banner.getImageUrl(),
                banner.getLink(),
                banner.getActive(),
                banner.getDisplayOrder(),
                banner.getId()
        );
    }

    // Delete banner
    @Override
    public int delete(String id) {

        return jdbcTemplate.update(deleteQuery, id);
    }
}