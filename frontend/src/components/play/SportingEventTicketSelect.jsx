import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { fetchVenueById } from "../../api/playApi";
import "./SportingEventTicketSelect.css";

const buildDefaultTicketCategories = (basePrice = 399) => {
  const numericPrice = Number(basePrice) > 0 ? Number(basePrice) : 399;
  return [
    {
      id: "standard-entry",
      name: "Standard Entry Pass",
      price: numericPrice,
      description: "General admission access for solo participants.",
    },
    {
      id: "pro-challenge",
      name: "Pro Challenge Pass",
      price: numericPrice + 200,
      description: "Priority check-in, official kit, and finisher certificate.",
    },
    {
      id: "doubles-team",
      name: "Team / Doubles Entry",
      price: Math.round(numericPrice * 1.8),
      description: "Team of 2 entry pass with shared warm-up lane and match kit.",
    },
  ];
};

export default function SportingEventTicketSelect() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const eventId = id || location.state?.event?.id || "";
  const [event, setEvent] = useState(() => ({
    id: eventId,
    title: "Sporting Event",
    date: "",
    startingPrice: 399,
    ...(location.state?.event || {}),
  }));

  useEffect(() => {
    if (location.state?.event || !eventId) return;
    let cancelled = false;
    fetchVenueById(eventId)
      .then((fetched) => {
        if (!cancelled && fetched) {
          setEvent((prev) => ({ ...prev, ...fetched }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [eventId, location.state]);

  const ticketCategories =
    Array.isArray(event.ticketCategories) && event.ticketCategories.length > 0
      ? event.ticketCategories
      : buildDefaultTicketCategories(event.startingPrice ?? event.priceNum);

  // Initialize quantities dynamically: pre-select 1 for the 2nd category (or 1st if only 1)
  const [quantities, setQuantities] = useState(() => {
    const initial = {};
    ticketCategories.forEach((cat, index) => {
      initial[cat.id] = index === 1 ? 1 : 0;
    });
    return initial;
  });

  const handleAdd = (catId) => {
    setQuantities((prev) => ({
      ...prev,
      [catId]: 1,
    }));
  };

  const handleIncrement = (catId) => {
    setQuantities((prev) => ({
      ...prev,
      [catId]: Math.min(10, (prev[catId] || 0) + 1),
    }));
  };

  const handleDecrement = (catId) => {
    setQuantities((prev) => ({
      ...prev,
      [catId]: Math.max(0, (prev[catId] || 0) - 1),
    }));
  };

  // Calculate totals
  const totalTickets = Object.values(quantities).reduce((a, b) => a + b, 0);
  const totalPrice = ticketCategories.reduce((sum, cat) => {
    return sum + (quantities[cat.id] || 0) * cat.price;
  }, 0);

  // Selected items breakdown
  const selectedItems = ticketCategories.filter((cat) => (quantities[cat.id] || 0) > 0).map(
    (cat) => ({
      ...cat,
      quantity: quantities[cat.id],
      subtotal: (quantities[cat.id] || 0) * cat.price,
    })
  );

  const handleAddToCart = () => {
    if (totalTickets === 0) return;

    navigate(`/sporting-events/${event.id || "se1"}/invoice`, {
      state: {
        event,
        selectedTickets: selectedItems,
        totalTickets,
        totalPrice,
      },
    });
  };

  return (
    <div className="ticket-select-root">
      {/* Top minimal header matching District by Zomato navbar */}
      <header className="ticket-select-navbar">
        <div className="ticket-select-nav-inner">
          <button
            type="button"
            className="ticket-nav-back-btn"
            onClick={() => navigate(-1)}
            aria-label="Back"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" width="20" height="20">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div className="ticket-select-event-meta">
            <h2 className="event-meta-title">{event.title}</h2>
            <p className="event-meta-sub">{event.date || "Sun, 15 Nov | 5 AM • Chennai"}</p>
          </div>

          <div className="ticket-select-nav-user">
            <div className="user-avatar-circle">
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
            </div>
          </div>
        </div>
      </header>

      {/* Main content area */}
      <main className="ticket-select-main">
        <div className="ticket-select-content">
          {/* Master Outer Container Box */}
          <div className="ticket-outer-panel">
            <div className="ticket-panel-header">
              <h3 className="choose-tickets-label">CHOOSE TICKETS</h3>
              <span className="choose-tickets-badge">
                {ticketCategories.length} Categories
              </span>
            </div>

            {/* Individual Ticket Boxes List */}
            <div className="ticket-cards-list">
              {ticketCategories.map((cat) => {
                const qty = quantities[cat.id] || 0;
                const isSelected = qty > 0;

                return (
                  <div
                    key={cat.id}
                    className={`ticket-category-card ${isSelected ? "selected" : ""}`}
                  >
                    {/* Top Row: Category Title & Type Badge */}
                    <div className="ticket-card-header">
                      <div className="ticket-title-row">
                        <h4 className="ticket-category-name">{cat.name}</h4>
                        <span className="ticket-type-pill">
                          {cat.id.includes("doubles") ? "Team of 2" : "Solo Entry"}
                        </span>
                      </div>
                    </div>

                    {/* Middle Row: Price & Action Inner Box */}
                    <div className="ticket-price-action-box">
                      <div className="ticket-price-info">
                        <span className="ticket-price-display">₹{cat.price}</span>
                        <span className="ticket-price-suffix">/ entry</span>
                      </div>

                      <div className="ticket-action-wrap">
                        {qty === 0 ? (
                          <button
                            type="button"
                            className="ticket-add-btn"
                            onClick={() => handleAdd(cat.id)}
                          >
                            ADD
                          </button>
                        ) : (
                          <div className="ticket-qty-control">
                            <button
                              type="button"
                              className="qty-btn"
                              onClick={() => handleDecrement(cat.id)}
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>
                            <span className="qty-number">{qty}</span>
                            <button
                              type="button"
                              className="qty-btn"
                              onClick={() => handleIncrement(cat.id)}
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom: Dedicated Description Box */}
                    <div className="ticket-desc-box">
                      <p className="ticket-category-desc">{cat.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Integrated Bottom Summary & Action Box merged inside 1 page box */}
            <div className={`ticket-panel-footer-box ${totalTickets > 0 ? "has-selection" : ""}`}>
              <div className="bottom-total-col">
                <span className="bottom-total-amount">₹{totalPrice}</span>
                <span className="bottom-total-count">
                  {totalTickets > 0
                    ? `${totalTickets} ${totalTickets === 1 ? "ticket" : "tickets"}`
                    : "0 tickets selected"}
                </span>
              </div>

              <button
                type="button"
                className={`add-to-cart-btn ${totalTickets > 0 ? "active" : "disabled"}`}
                onClick={handleAddToCart}
                disabled={totalTickets === 0}
              >
                BOOK TICKETS
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
