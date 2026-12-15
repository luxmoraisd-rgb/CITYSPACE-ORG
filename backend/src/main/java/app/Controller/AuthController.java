
package app.Controller;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.Service.AuthService;
import app.dto.LoginRequest;
import app.dto.LoginResponse;
import app.dto.OtpVerificationRequest;
import app.dto.PasswordResetRequest;
import app.entity.Auth;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final int PASSWORD_MIN_LENGTH = 8;
    private static final int PASSWORD_MAX_LENGTH = 22;

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public String register(@RequestBody Auth auth) {
        return authService.register(auth);
    }

    @PostMapping("/verify-email")
    public String verifyEmail(
            @RequestBody OtpVerificationRequest request) {

        return authService.verifyEmail(
                request.getEmail(),
                request.getOtp()
        );
    }

    @PostMapping("/send-reset-otp")
    public ResponseEntity<Map<String, Object>> sendPasswordResetOtp(
            @RequestBody OtpVerificationRequest request) {
        String message = authService.requestPasswordResetOtp(
                request.getEmail()
        );
        if ("Email is required".equals(message)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", message
            ));
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", message
        ));
    }

    @PostMapping("/verify-reset-otp")
    public ResponseEntity<Map<String, Object>> verifyPasswordResetOtp(
            @RequestBody OtpVerificationRequest request) {
        boolean verified = authService.verifyPasswordResetOtp(
                request.getEmail(),
                request.getOtp()
        );
        if (!verified) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Invalid or expired verification code."
            ));
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Verification code verified successfully."
        ));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, Object>> resetPassword(
            @RequestBody PasswordResetRequest request) {
        if (request.getNewPassword() == null
                || request.getNewPassword().length() < PASSWORD_MIN_LENGTH
                || request.getNewPassword().length() > PASSWORD_MAX_LENGTH) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Password must be between 8 and 22 characters."
            ));
        }

        boolean reset = authService.resetPassword(
                request.getEmail(),
                request.getOtp(),
                request.getNewPassword()
        );
        if (!reset) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "success", false,
                    "message", "Verify a valid password reset code before resetting your password."
            ));
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Password reset successfully. You can now sign in."
        ));
    }

    @PostMapping("/login")
    public String login(@RequestBody LoginRequest request) {

        return authService.login(
                request.getEmail(),
                request.getPassword(),
                request.isRememberMe()
        );
    }

    @PostMapping("/verify-login-otp")
    public LoginResponse verifyLoginOtp(
            @RequestBody OtpVerificationRequest request) {

        return authService.verifyLoginOtp(
                request.getEmail(),
                request.getOtp(),
                request.isRememberMe()
        );
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(HttpServletRequest request) {
        Long authId = resolveAuthId(request);
        String email = resolveAuthenticatedEmail(request);
        if (authId == null && email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please sign in to view your profile."));
        }
        return ResponseEntity.ok(authService.getProfile(authId, email));
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(
            HttpServletRequest request,
            @RequestBody Map<String, Object> updates) {
        Long authId = resolveAuthId(request);
        String email = resolveAuthenticatedEmail(request);
        if (authId == null && email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please sign in to update your profile."));
        }
        return ResponseEntity.ok(authService.updateProfile(authId, email, updates));
    }

    @PostMapping("/profile/email/request")
    public ResponseEntity<?> requestEmailChange(
            HttpServletRequest request,
            @RequestBody Map<String, String> body) {
        Long authId = resolveAuthId(request);
        String email = resolveAuthenticatedEmail(request);
        if (authId == null && email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please sign in to update your email."));
        }
        String newEmail = body != null ? body.get("email") : null;
        String message = authService.requestEmailChange(authId, email, newEmail);
        return ResponseEntity.ok(Map.of("success", true, "message", message));
    }

    @PostMapping("/profile/email/verify")
    public ResponseEntity<?> verifyEmailChange(
            HttpServletRequest request,
            @RequestBody Map<String, String> body) {
        Long authId = resolveAuthId(request);
        String email = resolveAuthenticatedEmail(request);
        if (authId == null && email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please sign in to verify your email."));
        }
        String otp = body != null ? body.get("otp") : null;
        return ResponseEntity.ok(authService.verifyEmailChange(authId, email, otp));
    }

    private Long resolveAuthId(HttpServletRequest request) {
        Object attr = request.getAttribute("authId");
        return attr instanceof Number number ? number.longValue() : null;
    }

    private String resolveAuthenticatedEmail(HttpServletRequest request) {
        Object attr = request.getAttribute("email");
        if (attr instanceof String email && !email.isBlank()) {
            return email.trim();
        }
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()) {
            String principal = authentication.getName();
            if (principal != null && !principal.isBlank() && !"anonymousUser".equals(principal)) {
                return principal;
            }
        }
        return null;
    }
}
