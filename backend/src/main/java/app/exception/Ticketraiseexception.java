package app.exception;

public class Ticketraiseexception extends RuntimeException {

    public Ticketraiseexception(String message) {
        super(message);
    }

    public Ticketraiseexception(String message, Throwable cause) {
        super(message, cause);
    }
}
