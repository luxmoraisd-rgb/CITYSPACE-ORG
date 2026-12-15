package app.Service.impl;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import app.Service.EmailService;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.util.StreamUtils;
import org.springframework.stereotype.Service;

@Service
public class EmailServiceimpl implements EmailService {

    private final JavaMailSender mailSender;

    public EmailServiceimpl(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Override
    public void sendOtp(String email, String otp) {
        sendMessage(
                email,
                "CitySpace Verification OTP",
                "Your CitySpace verification OTP is: " + otp
                        + "\n\nPlease use this OTP to verify your email or sign in."
        );
    }

    @Override
    public void sendEmailVerificationOtp(String email, String otp) {
        sendOtpTemplate(
                email,
                otp,
                "CitySpace Email Verification",
                "email/otp-email.html",
                "Use this code to verify your CitySpace email address. "
                        + "It expires in 5 minutes. Never share it with anyone.",
                "Email Verification",
                "Use the code below to verify your CitySpace email address.",
                "YOUR VERIFICATION CODE"
        );
    }

    @Override
    public void sendLoginOtp(String email, String otp) {
        sendOtpTemplate(
                email,
                otp,
                "CitySpace Login Verification",
                "email/otp-email.html",
                "Your CitySpace login verification code is: " + otp
                        + "\n\nIt expires in 5 minutes. Never share it with anyone.",
                "Login Verification",
                "Use the code below to complete sign-in to your CitySpace account.",
                "YOUR LOGIN CODE"
        );
    }

    @Override
    public void sendPasswordResetOtp(String email, String otp) {
        sendOtpTemplate(
                email,
                otp,
                "CitySpace Password Reset",
                "email/password-reset-otp.html",
                "Your CitySpace password reset code is: " + otp
                        + "\n\nIt expires in 5 minutes. If you did not request a reset, ignore this email.",
                "Password Reset Verification",
                "We received a request to reset the password for your CitySpace account.",
                "YOUR PASSWORD RESET CODE"
        );
    }

    private void sendOtpTemplate(
            String email,
            String otp,
            String subject,
            String templatePath,
            String plainText,
            String title,
            String description,
            String codeLabel) {
        MimeMessage message = mailSender.createMimeMessage();
        try {
            MimeMessageHelper helper =
                    new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setTo(email);
            helper.setSubject(subject);

            ClassPathResource templateResource = new ClassPathResource(templatePath);
            String html;
            try (InputStream templateStream = templateResource.getInputStream()) {
                html = StreamUtils.copyToString(templateStream, StandardCharsets.UTF_8);
            }

            String renderedHtml = html
                    .replace("{{otp_code}}", otp)
                    .replace("{{email_title}}", title)
                    .replace("{{email_message}}", description)
                    .replace("{{code_label}}", codeLabel);
            helper.setText(plainText, renderedHtml);
            helper.addInline(
                    "cityspaceLogo",
                    new ClassPathResource("email/cityspace-logo.png"),
                    "image/png"
            );
        } catch (IOException | MessagingException exception) {
            throw new MailPreparationException("Unable to prepare CitySpace OTP email", exception);
        }

        mailSender.send(message);
    }

    private void sendMessage(String email, String subject, String text) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject(subject);
        message.setText(text);
        mailSender.send(message);
    }
}