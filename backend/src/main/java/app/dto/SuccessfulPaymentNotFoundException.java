package app.dto;

public class SuccessfulPaymentNotFoundException extends RuntimeException {

    public SuccessfulPaymentNotFoundException(String message) {
        super(message);
    }
}