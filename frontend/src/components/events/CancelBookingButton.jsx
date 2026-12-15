import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axios";
import { cancelBooking } from "../../utils/bookingStorage";
import { HiOutlineX, HiOutlineExclamation } from "react-icons/hi";
import "./CancelBookingButton.css";
import { createPortal } from "react-dom";

const CancelBookingButton = ({ confirmationNumber }) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState("");

  const openPopup = () => {
    setError("");
    setIsOpen(true);
  };

  const closePopup = () => {
    if (!isCancelling) setIsOpen(false);
  };

  // Close with the Esc key
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape" && !isCancelling) setIsOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, isCancelling]);

  const handleConfirm = async () => {
    setIsCancelling(true);
    setError("");
    try {
      await axiosInstance.post(`/events/booking/${confirmationNumber}/cancel`);
      cancelBooking(confirmationNumber, "Cancelled by user", "");
      navigate("/events");
    } catch (err) {
      console.error("Cancel booking failed:", err);
      setError(err.response?.data?.message || "Could not cancel the booking. Please try again.");
      setIsCancelling(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="cbk-trigger"
        onClick={openPopup}
        disabled={!confirmationNumber}
      >
        <HiOutlineX />
        <span>Cancel / Manage</span>
      </button>

      {isOpen && createPortal(
        <div className="cbk-overlay" onClick={closePopup}>
          <div
            className="cbk-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cbk-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cbk-icon">
              <HiOutlineExclamation />
            </div>

            <h3 id="cbk-title">Cancel this booking?</h3>
            <p>Are you sure you want to cancel? This action cannot be undone.</p>
            <span className="cbk-id">{confirmationNumber}</span>

            {error && <div className="cbk-error" role="alert">{error}</div>}

            <div className="cbk-actions">
              <button
                type="button"
                className="cbk-keep"
                onClick={closePopup}
                disabled={isCancelling}
                autoFocus
              >
                Keep Booking
              </button>
              <button
                type="button"
                className="cbk-confirm"
                onClick={handleConfirm}
                disabled={isCancelling}
              >
                {isCancelling && <span className="cbk-spinner" />}
                {isCancelling ? "Cancelling..." : "Yes, Cancel"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default CancelBookingButton;