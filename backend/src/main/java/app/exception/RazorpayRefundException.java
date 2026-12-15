package app.exception;

public class RazorpayRefundException extends RuntimeException {

    public RazorpayRefundException(String message) {
        super(message);
    }

    public RazorpayRefundException(String message, Throwable cause) {
        super(message, cause);
    }
}