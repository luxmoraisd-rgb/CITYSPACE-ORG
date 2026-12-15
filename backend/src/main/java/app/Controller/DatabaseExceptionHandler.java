package app.Controller;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class DatabaseExceptionHandler {

    private static final Logger logger =
            LoggerFactory.getLogger(DatabaseExceptionHandler.class);

    @ExceptionHandler(CannotCreateTransactionException.class)
    public ResponseEntity<Map<String, Object>> handleDatabaseUnavailable(
            CannotCreateTransactionException exception) {
        logger.error("Unable to open a database transaction", exception);

        return databaseUnavailableResponse(
                "The authentication database is unavailable. Check the backend database configuration.");
    }

    @ExceptionHandler(CannotGetJdbcConnectionException.class)
    public ResponseEntity<Map<String, Object>> handleDatabaseConnectionFailure(
            CannotGetJdbcConnectionException exception) {
        logger.error("Unable to connect to the database", exception);

        return databaseUnavailableResponse(
                "Unable to connect to the database. Check MySQL is running and DB_PASSWORD is set.");
    }

    private ResponseEntity<Map<String, Object>> databaseUnavailableResponse(
            String message) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                Map.of(
                        "success", false,
                        "message", message
                )
        );
    }
}
