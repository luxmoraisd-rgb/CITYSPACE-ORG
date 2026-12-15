package app.mapper;

import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.Auth;

@Component
public class AuthRowMapper implements RowMapper<Auth> {

    @Override
    public Auth mapRow(ResultSet rs, int rowNum) throws SQLException {

        Auth auth = new Auth();

        auth.setId(rs.getLong("id"));
        auth.setName(rs.getString("name"));
        auth.setEmail(rs.getString("email"));
        auth.setPhone(rs.getString("phone"));
        auth.setPassword(rs.getString("password"));
        auth.setRole(rs.getString("role"));
        auth.setOtp(rs.getString("otp"));
        if (hasColumn(rs, "otp_expires_at")) {
            long otpExpiresAt = rs.getLong("otp_expires_at");
            if (!rs.wasNull()) {
                auth.setOtpExpiresAt(otpExpiresAt);
            }
        }
        auth.setEmailVerified(rs.getBoolean("email_verified"));
        auth.setStatus(rs.getString("status"));
        if (hasColumn(rs, "profile_picture")) {
            auth.setProfilePicture(rs.getString("profile_picture"));
        }

        return auth;
    }

    private boolean hasColumn(ResultSet rs, String columnName) throws SQLException {
        ResultSetMetaData metaData = rs.getMetaData();
        int columnCount = metaData.getColumnCount();
        for (int index = 1; index <= columnCount; index++) {
            if (columnName.equalsIgnoreCase(metaData.getColumnLabel(index))) {
                return true;
            }
        }
        return false;
    }
}