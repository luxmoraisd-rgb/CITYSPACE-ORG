
package app.service;

import java.util.Map;

import app.dto.LoginRequest;
import app.dto.LoginResponse;
import app.entity.Auth;

public interface AuthService {

    String register(Auth auth);



    String verifyEmail(String email, String otp);

    String requestPasswordResetOtp(String email);

    boolean verifyPasswordResetOtp(String email, String otp);

    boolean resetPassword(String email, String otp, String newPassword);

    String login(String email, String password, boolean rememberMe);

    LoginResponse verifyLoginOtp(
            String email,
            String otp,
            boolean rememberMe
    );

    Map<String, Object> getProfile(Long authId, String email);

    Map<String, Object> updateProfile(Long authId, String email, Map<String, Object> updates);

    String requestEmailChange(Long authId, String email, String newEmail);

    Map<String, Object> verifyEmailChange(Long authId, String email, String otp);
}
