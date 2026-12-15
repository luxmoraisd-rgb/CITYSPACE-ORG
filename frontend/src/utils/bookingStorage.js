// Storage and management utility for CitySpace event bookings and cancellations
const STORAGE_KEY = "cityspace_user_bookings";
const SESSION_KEY = "cityspace_current_booking";
const DEMO_BOOKING_IDS = new Set(["CS-EVT-849201", "CS-EVT-710432"]);

/**
 * Get all user bookings from localStorage
 */
export const getAllBookings = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const bookings = parsed.filter(
      (booking) => !DEMO_BOOKING_IDS.has(String(booking?.confirmationNumber || "").toUpperCase())
    );
    if (bookings.length !== parsed.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    }
    return bookings;
  } catch (err) {
    console.error("Error reading bookings:", err);
    return [];
  }
};

/**
 * Get a specific booking by confirmation number
 */
export const getBookingById = (confirmationNumber) => {
  if (!confirmationNumber) return null;
  const bookings = getAllBookings();
  const normalized = String(confirmationNumber).trim().toUpperCase();
  return bookings.find(
    (b) => String(b.confirmationNumber).toUpperCase() === normalized
  ) || null;
};

/**
 * Save a new booking to persistent storage
 */
export const saveBooking = (bookingData) => {
  try {
    const existing = getAllBookings();
    const confNumber =
      bookingData.confirmationNumber ||
      `CS-EVT-${Math.floor(100000 + Math.random() * 900000)}`;

    const newBooking = {
      ...bookingData,
      confirmationNumber: confNumber,
      status: "Confirmed",
      bookedAt: bookingData.bookedAt || new Date().toISOString(),
      cancellationPolicy:
        bookingData.cancellationPolicy ||
        "100% refund up to 24 hours prior to event",
    };

    // Filter out duplicate if same confirmation number exists
    const updated = [
      newBooking,
      ...existing.filter((b) => b.confirmationNumber !== confNumber),
    ];

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(newBooking));

    // Dispatch custom event to notify open components
    window.dispatchEvent(
      new CustomEvent("cityspace-bookings-updated", { detail: updated })
    );

    return newBooking;
  } catch (err) {
    console.error("Error saving booking:", err);
    return bookingData;
  }
};

/**
 * Cancel a booking by confirmation number
 */
export const cancelBooking = (confirmationNumber, reason = "", notes = "") => {
  try {
    const bookings = getAllBookings();
    const normalized = String(confirmationNumber).trim().toUpperCase();
    const target = bookings.find(
      (b) => String(b.confirmationNumber).toUpperCase() === normalized
    );

    if (!target) {
      return { success: false, message: "Booking not found" };
    }

    if (target.status === "Cancelled") {
      return { success: false, message: "Booking is already cancelled" };
    }

    const totalPaid = Number(target.priceDetails?.total || target.total || 0);
    // 100% refund policy
    const refundAmount = totalPaid;
    const refundId = `REF-${Math.floor(100000 + Math.random() * 900000)}`;

    const updatedBooking = {
      ...target,
      status: "Cancelled",
      cancelledAt: new Date().toISOString(),
      cancellationReason: reason || "Customer requested cancellation",
      cancellationNotes: notes,
      refundDetails: {
        refundId,
        amount: refundAmount,
        method: target.paymentMethod || "Original Payment Method",
        status: "Processing (3-5 business days)",
        estimatedDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString(
          "en-US",
          { month: "short", day: "numeric", year: "numeric" }
        ),
      },
    };

    const updatedList = bookings.map((b) =>
      String(b.confirmationNumber).toUpperCase() === normalized
        ? updatedBooking
        : b
    );

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));

    // Update current session booking if it matches
    try {
      const current = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "{}");
      if (
        current &&
        String(current.confirmationNumber).toUpperCase() === normalized
      ) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(updatedBooking));
      }
    } catch {
      // ignore session error
    }

    window.dispatchEvent(
      new CustomEvent("cityspace-bookings-updated", { detail: updatedList })
    );

    return {
      success: true,
      booking: updatedBooking,
      refundId,
      refundAmount,
    };
  } catch (err) {
    console.error("Error cancelling booking:", err);
    return { success: false, message: err.message || "Failed to cancel" };
  }
};

