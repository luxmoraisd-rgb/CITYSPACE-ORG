package app.Controller;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class MailExceptionHandler {

    private static final Logger logger =
            LoggerFactory.getLogger(MailExceptionHandler.class);

    @ExceptionHandler(MailException.class)
    public ResponseEntity<Map<String, Object>> handleMailException(
            MailException exception) {
        logger.error("Unable to send an authentication email", exception);

        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                Map.of(
                        "success", false,
                        "message", "Email delivery failed. Check the backend SMTP configuration and try again."
                )
        );
    }
}
