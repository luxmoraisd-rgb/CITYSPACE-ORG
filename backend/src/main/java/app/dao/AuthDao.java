
package app.dao;



import app.entity.Auth;

public interface AuthDao {

    Auth getByEmail(String email);

    Auth getById(Long id);

    int register(Auth auth);

    int updateOtp(String email, String otp, long expiresAtMillis);

    int verifyEmail(String email, String otp, long currentTimeMillis);

    int updatePassword(String email, String encodedPassword);

    int updateProfile(Long id, String name, String phone);

    int updateEmail(Long id, String newEmail);

    int updateProfilePicture(Long id, String profilePicture);
}
