package app.exception;

public class PaymentNotPendingException extends RuntimeException {
    public PaymentNotPendingException(String message) {
        super(message);
    }
}