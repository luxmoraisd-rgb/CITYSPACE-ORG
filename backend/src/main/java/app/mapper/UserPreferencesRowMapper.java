
package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;

import app.entity.UserPreferences;

public class UserPreferencesRowMapper
        implements RowMapper<UserPreferences> {

    @Override
    public UserPreferences mapRow(
            ResultSet rs, int rowNum) throws SQLException {

        UserPreferences preferences = new UserPreferences();

        preferences.setUserId(rs.getString("user_id"));
        preferences.setLanguage(rs.getString("language"));
        preferences.setTheme(rs.getString("theme"));

        return preferences;
    }
}

