
package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.UserPreferencesDao;
import app.entity.UserPreferences;
import app.mapper.UserPreferencesRowMapper;

@Repository
public class UserPreferencesDaoImpl implements UserPreferencesDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${user.preferences.get}")
    private String getPreferencesQuery;

    @Value("${user.preferences.update}")
    private String updatePreferencesQuery;

    @Value("${user.preferences.insert}")
    private String insertPreferencesQuery;

    public UserPreferencesDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public UserPreferences getPreferences(String userId) {

        List<UserPreferences> results = jdbcTemplate.query(
                getPreferencesQuery,
                new UserPreferencesRowMapper(),
                userId
        );

        return results.isEmpty() ? null : results.get(0);
    }

    @Override
    public void updatePreferences(
            String userId,
            String language,
            String theme) {

        int updated = jdbcTemplate.update(
                updatePreferencesQuery,
                language,
                theme,
                userId
        );

        if (updated == 0) {
            jdbcTemplate.update(
                    insertPreferencesQuery,
                    userId,
                    language,
                    theme
            );
        }
    }
}
