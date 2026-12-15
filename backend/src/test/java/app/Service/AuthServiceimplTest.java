package app.Service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import app.config.JwtUtil;
import app.dto.LoginResponse;
import app.entity.Auth;
import app.repository.AuthRepository;
import app.Service.impl.AuthServiceimpl;

@ExtendWith(MockitoExtension.class)
class AuthServiceimplTest {

    @Mock
    private AuthRepository authRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private EmailService emailService;

    @Mock
    private JwtUtil jwtUtil;

    @InjectMocks
    private AuthServiceimpl authService;

    @Test
    void registrationVerificationOtpExpiresAfterFiveMinutes() {
        String email = "user@example.com";
        Auth auth = new Auth();
        auth.setEmail(email);
        auth.setPassword("Password1!");
        when(authRepository.register(any(Auth.class))).thenReturn(1);

        long beforeRegistration = System.currentTimeMillis();
        assertEquals(
                "Registration successful. Verification OTP sent to your email.",
                authService.register(auth)
        );

        assertTrue(auth.getOtpExpiresAt() > beforeRegistration);
        assertTrue(auth.getOtpExpiresAt() <= beforeRegistration + 5 * 60 * 1000 + 1000);
        verify(emailService).sendEmailVerificationOtp(eq(email), anyString());
    }

    @Test
    void emailVerificationRejectsExpiredOtp() {
        String email = "user@example.com";
        String otp = "123456";
        Auth auth = new Auth();
        auth.setOtp(otp);
        auth.setOtpExpiresAt(System.currentTimeMillis() - 1);
        when(authRepository.getByEmail(email)).thenReturn(auth);

        assertEquals(
                "Invalid or expired verification code",
                authService.verifyEmail(email, otp)
        );
        verify(authRepository, never()).verifyEmail(eq(email), eq(otp), anyLong());
    }

    @Test
    void loginOtpCannotAuthenticateAnUnverifiedEmail() {
        String email = "user@example.com";
        Auth auth = new Auth();
        auth.setEmail(email);
        auth.setOtp("123456");
        auth.setEmailVerified(false);
        when(authRepository.getByEmail(email)).thenReturn(auth);

        LoginResponse response = authService.verifyLoginOtp(email, "123456", false);

        assertEquals("Please verify your email first", response.getMessage());
        assertNull(response.getToken());
    }

    @Test
    void registerRejectsMalformedEmailBeforeSavingOrSendingOtp() {
        Auth auth = new Auth();
        auth.setEmail("user@gmail");
        auth.setPassword("Password1!");

        assertEquals("Please enter a valid email address", authService.register(auth));

        verify(authRepository, never()).register(auth);
        verify(emailService, never()).sendOtp(anyString(), anyString());
    }

    @Test
    void registerRejectsMisspelledGmailDomainBeforeSendingOtp() {
        Auth auth = new Auth();
        auth.setEmail("sugisivam@gmai.com");
        auth.setPassword("Password1!");

        assertEquals(
                "Please check your email domain. Did you mean gmail.com?",
                authService.register(auth)
        );

        verify(authRepository, never()).register(auth);
        verify(emailService, never()).sendOtp(anyString(), anyString());
    }

    @Test
    void resetPasswordUpdatesDatabaseOnlyAfterOtpVerification() {
        String email = "user@example.com";
        String newPassword = "newpass8";
        String encodedPassword = "$2a$encoded";
        Auth auth = new Auth();
        auth.setEmail(email);

        when(authRepository.getByEmail(email)).thenReturn(auth);
        when(passwordEncoder.encode(newPassword)).thenReturn(encodedPassword);
        when(authRepository.updatePassword(email, encodedPassword)).thenReturn(1);

        authService.requestPasswordResetOtp(email);

        ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendPasswordResetOtp(
                eq(email),
                otpCaptor.capture()
        );
        String otp = otpCaptor.getValue();

        assertFalse(authService.resetPassword(email, otp, newPassword));
        assertFalse(authService.verifyPasswordResetOtp(email, "000000"));
        assertTrue(authService.verifyPasswordResetOtp(email, otp));
        assertTrue(authService.resetPassword(email, otp, newPassword));

        verify(passwordEncoder).encode(newPassword);
        verify(authRepository).updatePassword(email, encodedPassword);
    }

    @Test
    void passwordResetOtpIsSixDigits() {
        Auth auth = new Auth();
        auth.setEmail("user@example.com");
        when(authRepository.getByEmail(anyString())).thenReturn(auth);

        authService.requestPasswordResetOtp(auth.getEmail());

        ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendPasswordResetOtp(
                eq(auth.getEmail()),
                otpCaptor.capture()
        );
        assertTrue(otpCaptor.getValue().matches("\\d{6}"));
    }

    @Test
    void loginOtpCannotBeResentWithinThirtySeconds() {
        String email = "user@example.com";
        Auth auth = new Auth();
        auth.setEmail(email);
        auth.setPassword("encoded-password");
        auth.setEmailVerified(true);
        auth.setStatus("APPROVED");

        when(authRepository.getByEmail(email)).thenReturn(auth);
        when(passwordEncoder.matches("password", "encoded-password")).thenReturn(true);
        when(authRepository.updateOtp(eq(email), anyString(), anyLong())).thenReturn(1);

        long beforeLogin = System.currentTimeMillis();
        assertEquals(
                "Login OTP sent to your email.",
                authService.login(email, "password", false)
        );
        assertTrue(authService.login(email, "password", false).startsWith("Please wait "));

        ArgumentCaptor<Long> expiryCaptor = ArgumentCaptor.forClass(Long.class);
        verify(authRepository).updateOtp(eq(email), anyString(), expiryCaptor.capture());
        assertTrue(expiryCaptor.getValue() > beforeLogin);
        assertTrue(expiryCaptor.getValue() <= beforeLogin + 5 * 60 * 1000 + 1000);
        verify(emailService).sendLoginOtp(eq(email), anyString());
    }

    @Test
    void expiredLoginOtpCannotAuthenticate() {
        String email = "user@example.com";
        Auth auth = new Auth();
        auth.setEmail(email);
        auth.setOtp("123456");
        auth.setEmailVerified(true);
        auth.setOtpExpiresAt(System.currentTimeMillis() - 1);
        when(authRepository.getByEmail(email)).thenReturn(auth);

        LoginResponse response = authService.verifyLoginOtp(email, "123456", false);

        assertEquals("Invalid or expired OTP", response.getMessage());
        assertNull(response.getToken());
    }
}
