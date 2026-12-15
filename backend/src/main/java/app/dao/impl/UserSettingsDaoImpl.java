package app.dao.impl;

import app.dao.UserSettingsDao;
import app.entity.UserSettings;
import app.mapper.UserSettingsRowMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class UserSettingsDaoImpl implements UserSettingsDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${userSettings.profile.get}")
    private String getProfileQuery;

    @Value("${userSettings.profile.update}")
    private String updateProfileQuery;

    @Value("${userSettings.profile.email.exists}")
    private String emailExistsQuery;

    public UserSettingsDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public UserSettings getProfile(String userId) {

        try {
            return jdbcTemplate.queryForObject(
                    getProfileQuery,
                    new UserSettingsRowMapper(),
                    userId
            );
        } catch (EmptyResultDataAccessException exception) {
            return null;
        }
    }
    @Override
    public boolean updateProfile(
            String userId,
            String name,
            String email) {

        int rows = jdbcTemplate.update(
                updateProfileQuery,
                name,
                email,
                userId,
                userId
        );

        return rows > 0;
    }

    @Override
    public boolean emailExists(String email, String userId) {

        Integer count = jdbcTemplate.queryForObject(
                emailExistsQuery,
                Integer.class,
                email,
                userId
        );

        return count != null && count > 0;
    }
}