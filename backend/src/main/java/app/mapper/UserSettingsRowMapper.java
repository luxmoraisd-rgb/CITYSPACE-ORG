
package app.mapper;

import app.entity.UserSettings;
import org.springframework.jdbc.core.RowMapper;

import java.sql.ResultSet;
import java.sql.SQLException;

public class UserSettingsRowMapper implements RowMapper<UserSettings> {

    @Override
    public UserSettings mapRow(ResultSet rs, int rowNum)
            throws SQLException {

        UserSettings user = new UserSettings();

        user.setId(rs.getString("id"));
        user.setName(rs.getString("name"));
        user.setEmail(rs.getString("email"));

        return user;
    }
}