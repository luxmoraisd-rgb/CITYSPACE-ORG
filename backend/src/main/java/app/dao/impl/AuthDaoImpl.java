
package app.dao.impl;

import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import app.dao.AuthDao;
import app.entity.Auth;
import app.mapper.AuthRowMapper;

@Component
public class AuthDaoImpl implements AuthDao {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private AuthRowMapper authRowMapper;

    @Value("${auth.getByEmail}")
    private String getByEmailQuery;

    @Value("${auth.getAuthById}")
    private String getByIdQuery;

    @Value("${auth.register}")
    private String registerQuery;

    @Value("${auth.updateOtp}")
    private String updateOtpQuery;

    @Value("${auth.verifyEmail}")
    private String verifyEmailQuery;

    @Value("${auth.updatePassword}")
    private String updatePasswordQuery;

    @Value("${auth.updateProfile}")
    private String updateProfileQuery;

    @Value("${auth.updateEmail}")
    private String updateEmailQuery;

    @Value("${auth.updateProfilePicture}")
    private String updateProfilePictureQuery;

    private final ConcurrentMap<Long, String> fallbackProfilePictures =
            new ConcurrentHashMap<>();

    @Override
    public Auth getByEmail(String email) {

        List<Auth> users = jdbcTemplate.query(
                getByEmailQuery,
                authRowMapper,
                email
        );

        if (users.isEmpty()) {
            return null;
        }

        return attachFallbackPicture(users.get(0));
    }

    @Override
    public Auth getById(Long id) {

        if (id == null) {
            return null;
        }

        List<Auth> users = jdbcTemplate.query(
                getByIdQuery,
                authRowMapper,
                id
        );

        if (users.isEmpty()) {
            return null;
        }

        return attachFallbackPicture(users.get(0));
    }

    @Override
    public int register(Auth auth) {

        return jdbcTemplate.update(
                registerQuery,
                auth.getName(),
                auth.getEmail(),
                auth.getPhone(),
                auth.getRole(),
                auth.getPassword(),
                auth.getStatus(),
                auth.getOtp(),
                auth.isEmailVerified(),
                auth.getOtpExpiresAt()
        );
    }

    @Override
    public int updateOtp(String email, String otp, long expiresAtMillis) {

        return jdbcTemplate.update(
                updateOtpQuery,
                otp,
                expiresAtMillis,
                email
        );
    }

    @Override
    public int verifyEmail(String email, String otp, long currentTimeMillis) {

        return jdbcTemplate.update(
                verifyEmailQuery,
                email,
                otp,
                currentTimeMillis
        );
    }

    @Override
    public int updatePassword(String email, String encodedPassword) {

        return jdbcTemplate.update(
                updatePasswordQuery,
                encodedPassword,
                email
        );
    }

    @Override
    public int updateProfile(Long id, String name, String phone) {

        return jdbcTemplate.update(
                updateProfileQuery,
                name,
                phone,
                id
        );
    }

    @Override
    public int updateEmail(Long id, String newEmail) {

        return jdbcTemplate.update(
                updateEmailQuery,
                newEmail,
                id
        );
    }

    @Override
    public int updateProfilePicture(Long id, String profilePicture) {

        if (id == null) {
            return 0;
        }

        if (profilePicture != null && !profilePicture.isBlank()) {
            fallbackProfilePictures.put(id, profilePicture);
        } else {
            fallbackProfilePictures.remove(id);
        }

        try {
            return jdbcTemplate.update(
                    updateProfilePictureQuery,
                    profilePicture,
                    id
            );
        } catch (DataAccessException ignored) {
            return 1;
        }
    }

    private Auth attachFallbackPicture(Auth auth) {

        if (auth != null
                && (auth.getProfilePicture() == null
                || auth.getProfilePicture().isBlank())
                && auth.getId() != null) {

            String cached = fallbackProfilePictures.get(auth.getId());

            if (cached != null) {
                auth.setProfilePicture(cached);
            }
        }

        return auth;
    }
}
