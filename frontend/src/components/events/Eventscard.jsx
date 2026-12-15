import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import FavoriteButton from "../home/FavoriteButton";
import { isUserLoggedIn, requireAuthForBooking } from "../../utils/authCheck";
import { fetchRatingSummary } from "../../api/reviewApi";
import eventsBannerImg from "../../Assets/events banner.jpg";
import "./Eventscard.css";

const getCategoryEmoji = (cat) => {
  if (!cat) return "🎭";
  const c = cat.toLowerCase();
  if (c.includes("music") || c.includes("gig") || c.includes("concert")) return "🎵";
  if (c.includes("comedy") || c.includes("standup")) return "🎭";
  if (c.includes("workshop") || c.includes("craft") || c.includes("art")) return "🎨";
  if (c.includes("fest") || c.includes("fair")) return "🎪";
  if (c.includes("theatre") || c.includes("theater") || c.includes("drama")) return "🎭";
  if (c.includes("food") || c.includes("dine") || c.includes("dining")) return "🍲";
  if (c.includes("nightlife") || c.includes("club") || c.includes("dj")) return "🍸";
  if (c.includes("conference") || c.includes("talk")) return "🎤";
  if (c.includes("screen") || c.includes("movie")) return "🎬";
  if (c.includes("sport") || c.includes("match") || c.includes("play")) return "🏅";
  if (c.includes("fitness") || c.includes("marathon")) return "💪";
  return "🎭";
};

const Eventscard = ({
  id,
  vendorId,
  title,
  name,
  location,
  date,
  price,
  originalPrice,
  image,
  category,
  badge,
  type = "event", // "event" | "theatre" | "venue" | "artist"
  rating = 0.0,
  distance,
  nextEvent,
  nextEventDate,
  actionText,
  targetRoute,
  fallbackImage,
  fallbackPrice = "₹499",
  priceLabel = "PASS FROM",
  showPrice = true,
  showDateChip = true,
  showFavorite = true,
  onCardClick,
  onActionClick,
  favoriteItem,
  subtitle,
  showImage = true,
  className = "",
}) => {
  const navigate = useNavigate();
  const [eventRatingState, setEventRatingState] = useState({
    id: "",
    status: "loading",
    rating: 0,
  });
  const ratingEventId = String(id || "").trim();

  useEffect(() => {
    if (type !== "event" || !ratingEventId) {
      setEventRatingState({ id: ratingEventId, status: "error", rating: 0 });
      return undefined;
    }

    let cancelled = false;
    setEventRatingState({ id: ratingEventId, status: "loading", rating: 0 });
    fetchRatingSummary(ratingEventId)
      .then((summary) => {
        if (!cancelled) {
          setEventRatingState({
            id: ratingEventId,
            status: "loaded",
            rating: summary.averageRating,
          });
        }
      })
      .catch((error) => {
        console.error(`Failed to load the rating for event ${ratingEventId}.`, error);
        if (!cancelled) {
          setEventRatingState({ id: ratingEventId, status: "error", rating: 0 });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [ratingEventId, type]);

  const displayTitle = title || name || "Exclusive Event";
  const displayLocation = location || (distance ? `${distance} away` : "City Centre");
  const displayDate = date || nextEventDate || "Upcoming Dates";

  let displayBadge = badge;
  if (!displayBadge) {
    if (type === "theatre" || category === "Theatre") displayBadge = "THEATRE SPECIAL";
    else if (type === "venue") displayBadge = "TOP VENUE";
    else if (type === "artist") displayBadge = "STAR ARTIST";
  }

  const displayActionBtnText = (() => {
    if (actionText && typeof actionText === "string") {
      if (actionText.includes("•") || actionText.includes("₹")) {
        const cleaned = actionText.split("•")[0].trim();
        return cleaned || "View Details";
      }
      return actionText;
    }
    return type === "venue" ? "Explore Venue" : type === "artist" ? "Book Now" : "Book Pass";
  })();

  const computeRoute = () => {
    if (targetRoute) return targetRoute;
    if (type === "artist") return `/artists/${id}`;
    if (type === "venue") return "/events/venues";
    const cleanId = String(id || "").replace(/^(dining|experience|venue|store|activity):/i, "");
    return `/events/${cleanId}`;
  };
  const route = computeRoute();

  const fallbackImg = fallbackImage || eventsBannerImg;
  const posterImage = image || fallbackImg;

  const handleCardClick = () => {
    if (onCardClick) {
      onCardClick();
      return;
    }

    const cardObj = {
      id,
      vendorId,
      title: displayTitle,
      name: displayTitle,
      location: displayLocation,
      date: displayDate,
      price,
      image: posterImage,
      category,
    };
    navigate(route, {
      state: {
        event: cardObj,
        experience: cardObj,
        diningData: cardObj,
        venue: cardObj,
        activity: cardObj,
        store: cardObj,
      },
    });
  };

  const handleActionClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onActionClick) {
      onActionClick(e);
      return;
    }

    if (type === "venue") {
      navigate("/events/venues");
    } else if (type === "artist") {
      navigate(`/artists/${id}`);
    } else {
      if (!isUserLoggedIn()) {
        requireAuthForBooking(navigate, "Please sign in first to proceed with booking.");
        return;
      }
      navigate("/events/booking", {
        state: {
          event: {
            id,
            vendorId,
            title: displayTitle,
            name: displayTitle,
            location: displayLocation,
            date: displayDate,
            price,
            image: posterImage,
            category,
          },
        },
      });
    }
  };

  const formattedPrice = (() => {
    if (price == null || price === "") return fallbackPrice;
    const cleaned = String(price).replace(/onwards/gi, "").trim();
    if (!cleaned) return fallbackPrice;
    if (cleaned === "0" || cleaned.toLowerCase() === "free") return "Free";
    return cleaned.startsWith("₹") ? cleaned : `₹${cleaned}`;
  })();

  const activeEventRatingState = eventRatingState.id === ratingEventId
    ? eventRatingState
    : { status: "loading", rating: 0 };
  const parsedRating = Number(rating);
  const numericRating = type === "event"
    ? activeEventRatingState.rating
    : Number.isFinite(parsedRating) ? parsedRating : 0;
  const shouldShowRating = type === "event"
    ? activeEventRatingState.status !== "error"
    : numericRating > 0;
  const categoryEmoji = getCategoryEmoji(category);
  const displayCategory =
    category || (type === "venue" ? "Venue" : type === "artist" ? "Artist" : "Live Event");

  if (type === "artist") {
    return (
      <article
        className={`events-card ev-artist-item type-artist ${className}`.trim()}
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && handleCardClick()}
        aria-label={`${displayTitle}, ${displayLocation}`}
      >
        <div className="ev-artist-avatar-ring">
          <div className="ev-artist-avatar-inner">
            {showImage && (
              <img
                src={posterImage}
                alt={displayTitle}
                className="ev-artist-avatar-img"
                loading="lazy"
                onError={(e) => {
                  if (fallbackImg && e.currentTarget.src !== fallbackImg) {
                    e.currentTarget.src = fallbackImg;
                  }
                }}
              />
            )}
          </div>
        </div>

        <h3 className="ev-artist-name" title={displayTitle}>
          {displayTitle}
        </h3>
      </article>
    );
  }

  return (
    <article
      className={`events-card ev-ticket-card type-${type} ${className}`.trim()}
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && handleCardClick()}
      aria-label={`${displayTitle}, ${displayLocation}`}
    >
      <div className="ev-card-media">
        {showImage && (
          <img
            src={posterImage}
            alt={displayTitle}
            className="ev-card-img"
            loading="lazy"
            onError={(e) => {
              if (fallbackImg && e.currentTarget.src !== fallbackImg) {
                e.currentTarget.src = fallbackImg;
              }
            }}
          />
        )}
        <div className="ev-card-scrim" aria-hidden="true" />

        <div className="ev-card-top-badges">
          <span className="ev-card-cat-pill">
            <span aria-hidden="true">{categoryEmoji}</span>
            <span>{displayCategory}</span>
          </span>
          {displayBadge && (
            <span className="ev-card-special-pill">{displayBadge}</span>
          )}
        </div>

        {showFavorite && (
          <FavoriteButton
            className="card-favorite-button"
            item={favoriteItem || {
              id: `experience:${id}`,
              eventId: id,
              title: displayTitle,
              category: displayCategory,
              location: displayLocation,
              image: posterImage,
              price: formattedPrice,
              date: displayDate,
              rating: numericRating.toFixed(1),
              route,
              state: {
                event: {
                  id,
                  title: displayTitle,
                  location: displayLocation,
                  date: displayDate,
                  price,
                  image: posterImage,
                },
              },
            }}
          />
        )}

        {(showDateChip || shouldShowRating) && (
          <div className="ev-card-media-bottom">
            {showDateChip && (
              <span className="ev-card-date-chip">
                <svg
                  className="ev-card-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>{displayDate}</span>
              </span>
            )}

            {shouldShowRating && (
              <span className="ev-card-rating-pill">★ {numericRating.toFixed(1)}</span>
            )}
          </div>
        )}
      </div>

      <div className="ev-card-body">
        <h3 className="ev-card-title" title={displayTitle}>
          {displayTitle}
        </h3>

        <p className="ev-card-location" title={displayLocation}>
          <svg
            className="ev-card-pin-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{displayLocation}</span>
        </p>

        {subtitle && (
          <p className="ev-card-next-up" title={subtitle}>
            {subtitle}
          </p>
        )}

        {nextEvent && (
          <p className="ev-card-next-up" title={nextEvent}>
            Next: {nextEvent}
          </p>
        )}
      </div>

      <div className={`ev-card-footer ${showPrice ? "" : "has-no-price"}`}>
        {showPrice && (
          <div className="ev-card-price-wrap">
            {priceLabel && <span className="ev-card-price-label">{priceLabel}</span>}
            <span className="ev-card-price-value">{formattedPrice}</span>
            {originalPrice && (
              <span className="ev-card-original-price">
                ₹{Number(originalPrice).toLocaleString("en-IN")}
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          className="ev-card-cta-btn"
          tabIndex={-1}
          onClick={handleActionClick}
        >
          <span>{displayActionBtnText}</span>
          <svg
            className="ev-card-cta-arrow"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
      </div>
    </article>
  );
};

export default Eventscard;
