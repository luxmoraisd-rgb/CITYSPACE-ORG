package app.exception;

public class SuccessfulPaymentNotFoundException extends RuntimeException {

    public SuccessfulPaymentNotFoundException(String message) {
        super(message);
    }
}