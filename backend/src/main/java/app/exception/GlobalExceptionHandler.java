
package app.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(value = EventNotAvailableException.class)
    public ResponseEntity<?> eventNotFoundException(EventNotAvailableException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(value = UserIdNotFoundException.class)
    public ResponseEntity<?> userIdNotFoundException(UserIdNotFoundException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(value = AccessDeniedException.class)
    public ResponseEntity<?> accessDeniedException(AccessDeniedException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(value = DiningEventNotAvailableException.class)
    public ResponseEntity<?> diningEventNotAvailableException(DiningEventNotAvailableException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(value = InvalidBookingDateException.class)
    public ResponseEntity<?> invalidBookingDateException(InvalidBookingDateException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(value = SlotExpiredException.class)
    public ResponseEntity<?> slotExpiredException(SlotExpiredException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.GONE);
    }

    @ExceptionHandler(value = TableNotAvailableException.class)
    public ResponseEntity<?> tableNotAvailableException(TableNotAvailableException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.CONFLICT);
    }

    @ExceptionHandler(value = InvalidGuestCountException.class)
    public ResponseEntity<?> invalidGuestCountException(InvalidGuestCountException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(value = VendorNotAvailableException.class)
    public ResponseEntity<?> vendorNotAvailableException(VendorNotAvailableException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(value = SlotNotAvailableException.class)
    public ResponseEntity<?> slotNotAvailableException(SlotNotAvailableException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(value = ReviewNotFoundException.class)
    public ResponseEntity<?> reviewNotFoundException(ReviewNotFoundException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(value = BookingNotAvailableException.class)
    public ResponseEntity<?> bookingNotAvailableException(BookingNotAvailableException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.CONFLICT);
    }

    @ExceptionHandler(value = BookingNotFoundException.class)
    public ResponseEntity<?> bookingNotFoundException(BookingNotFoundException e) {
        return new ResponseEntity<>(e.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleNotFound(
            ResourceNotFoundException ex) {

        Map<String, String> body = new LinkedHashMap<>();
        body.put("error", "Not Found");
        body.put("message", ex.getMessage());

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(
            MethodArgumentNotValidException ex) {

        Map<String, String> errors = new LinkedHashMap<>();

        ex.getBindingResult().getFieldErrors().forEach(error ->
                errors.putIfAbsent(
                        error.getField(),
                        error.getDefaultMessage()));

        return ResponseEntity.badRequest().body(errors);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadRequest(
            IllegalArgumentException ex) {

        Map<String, String> body = new LinkedHashMap<>();
        body.put("error", "Bad Request");
        body.put("message", ex.getMessage());

        return ResponseEntity.badRequest().body(body);
    }
	
	@ExceptionHandler(WishlistException.class)
    public ResponseEntity<?> handleWishlistException(
            WishlistException ex) {

       

        return ResponseEntity
                .status(HttpStatus.ALREADY_REPORTED)
                .body(ex.getMessage());
    }
    
    @ExceptionHandler(Ticketraiseexception.class)
    public ResponseEntity<?> handleTicketException(
            Ticketraiseexception ex) {

        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ex.getMessage());
    }
    @ExceptionHandler(PaymentNotPendingException.class)
	public ResponseEntity<String> handlePaymentNotPending(
	        PaymentNotPendingException ex) {
	    return ResponseEntity.status(HttpStatus.CONFLICT).body(ex.getMessage());
	}

	@ExceptionHandler(PaymentNotFoundException.class)
	public ResponseEntity<String> handlePaymentNotFound(
	        PaymentNotFoundException ex) {
	    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ex.getMessage());
	}

	@ExceptionHandler(PaymentOwnershipException.class)
	public ResponseEntity<String> handlePaymentOwnership(
	        PaymentOwnershipException ex) {
	    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
	}

	@ExceptionHandler(PaymentVerificationException.class)
	public ResponseEntity<String> handlePaymentVerification(
	        PaymentVerificationException ex) {
	    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ex.getMessage());
	}

	@ExceptionHandler(PaymentProcessingException.class)
	public ResponseEntity<String> handlePaymentProcessing(
	        PaymentProcessingException ex) {
	    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(ex.getMessage());
	}
	
	
	@ExceptionHandler(CancellationAlreadyExistsException.class)
	public ResponseEntity<String> cancellationAlreadyExistsException(
	        CancellationAlreadyExistsException ex) {
	    return ResponseEntity.status(HttpStatus.CONFLICT).body(ex.getMessage());
	}
	
	@ExceptionHandler(BookingCancellationNotAllowedException.class)
	public ResponseEntity<String> bookingCancellationNotAllowedException(
			BookingCancellationNotAllowedException ex) {
	    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
	}
	
	@ExceptionHandler(InvalidBookingStatusException.class)
	public ResponseEntity<String> invalidBookingStatusException(
			InvalidBookingStatusException ex) {
	    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
	}
	
	@ExceptionHandler(SuccessfulPaymentNotFoundException.class)
	public ResponseEntity<String> handleSuccessfulPaymentNotFound(
	        SuccessfulPaymentNotFoundException ex) {

	    return ResponseEntity
	            .status(HttpStatus.NOT_FOUND)
	            .body(ex.getMessage());
	}


	@ExceptionHandler(RazorpayRefundException.class)
	public ResponseEntity<String> handleRazorpayRefundException(
	        RazorpayRefundException ex) {

	    return ResponseEntity
	            .status(HttpStatus.BAD_GATEWAY)
	            .body(ex.getMessage());
	}


	@ExceptionHandler(RefundNotAllowedException.class)
	public ResponseEntity<String> handleRefundNotAllowed(
	        RefundNotAllowedException ex) {

	    return ResponseEntity
	            .status(HttpStatus.CONFLICT)
	            .body(ex.getMessage());
	}

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<Map<String, String>> handleSqlException(
            DataAccessException ex) {

        ex.printStackTrace();

        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of(
                        "message", "Database operation failed",
                        "error", ex.getMostSpecificCause().getMessage()
                ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleGeneralException(
            Exception ex) {

        ex.printStackTrace();

        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "Internal server error"));
    }
}


