package app.exception;

public class CancellationAlreadyExistsException
        extends RuntimeException {

    public CancellationAlreadyExistsException(String message) {
        super(message);
    }
}