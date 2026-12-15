import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { useLocationContext } from './LocationContext';
import CategoryHeroBanner from '../common/CategoryHeroBanner';
import homeBannerImg from '../../Assets/home banner.jpg';
import { fetchHomeData } from '../../api/homeApi';
import {
  formatIsoOrDisplayDate,
  formatTimeSlot,
} from '../../utils/eventSchedule';
import FavoriteButton from './FavoriteButton';
import { extractCityName, matchesCityLocation } from '../../utils/location';
import './Home.css';
import Footer from './Footer';

const getCategoryIcon = (cat) => {
  if (!cat) return "✨";
  const c = String(cat).toLowerCase();
  if (c.includes("music") || c.includes("concert") || c.includes("gig")) return "🎵";
  if (c.includes("comedy") || c.includes("standup")) return "🎤";
  if (c.includes("theatre") || c.includes("drama")) return "🎭";
  if (c.includes("din") || c.includes("food") || c.includes("drink")) return "🍽️";
  if (c.includes("store") || c.includes("shop")) return "🛍️";
  if (c.includes("activ") || c.includes("workshop") || c.includes("craft")) return "🎯";
  if (c.includes("fest") || c.includes("fair")) return "🎪";
  if (c.includes("sport") || c.includes("play") || c.includes("fitness") || c.includes("venue")) return "🏅";
  return "✨";
};

// Safe date formatter that preserves original dates
const formatEventDisplayDate = (rawDate) => {
  if (!rawDate) return '';
  const trimmed = String(rawDate).trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    const dt = new Date(y, m, d);
    if (!Number.isNaN(dt.getTime())) {
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return `${days[dt.getDay()]}, ${dt.getDate()} ${months[dt.getMonth()]}, ${dt.getFullYear()}`;
    }
  }
  return formatIsoOrDisplayDate(trimmed);
};

// Helper: Extract clean ID without synthetic prefixes (e.g. "dining:5" -> "5")
const getCleanId = (event) => {
  if (!event) return '';
  const raw =
    event.rawId ||
    event.eventId ||
    event.activityId ||
    event.venueId ||
    event.storeId ||
    event.id ||
    '';
  return String(raw).replace(/^(dining|experience|venue|store|activity):/i, '').trim();
};

// Helper: Classify category
const detectCategoryType = (event, fallback = '') => {
  if (!event && !fallback) return 'event';
  const cat = String(
    event?.categoryName ||
    event?.category ||
    event?.type ||
    event?.categoryType ||
    fallback ||
    ''
  ).toLowerCase();

  if (
    cat.includes('activ') ||
    cat.includes('workshop') ||
    cat.includes('craft') ||
    cat.includes('adventure') ||
    cat.includes('pottery') ||
    cat.includes('water park') ||
    cat.includes('theme park') ||
    cat.includes('amusement') ||
    event?.type === 'activity' ||
    Boolean(event?.activityId)
  ) {
    return 'activity';
  }

  if (
    cat.includes('play') ||
    cat.includes('sport') ||
    cat.includes('venue') ||
    cat.includes('turf') ||
    cat.includes('badminton') ||
    cat.includes('cricket') ||
    cat.includes('football') ||
    cat.includes('tennis') ||
    cat.includes('pickleball') ||
    cat.includes('swimming') ||
    cat.includes('padel') ||
    cat.includes('squash') ||
    cat.includes('arena') ||
    cat.includes('basketball') ||
    cat.includes('volleyball') ||
    cat.includes('snooker') ||
    cat.includes('pool') ||
    event?.type === 'play' ||
    Boolean(event?.venueId)
  ) {
    return 'play';
  }

  if (
    cat.includes('din') ||
    cat.includes('rest') ||
    cat.includes('food') ||
    cat.includes('drink') ||
    cat.includes('cafe') ||
    cat.includes('bistro') ||
    cat.includes('culinary') ||
    cat.includes('buffet') ||
    event?.type === 'dining' ||
    event?.categoryType === 'dining' ||
    Boolean(event?.diningData) ||
    Boolean(event?.menuImages) ||
    Boolean(event?.seatingAreas)
  ) {
    return 'dining';
  }

  if (
    cat.includes('store') ||
    cat.includes('shop') ||
    cat.includes('retail') ||
    cat.includes('mall') ||
    cat.includes('market') ||
    cat.includes('merchandise') ||
    cat.includes('apparel') ||
    cat.includes('fashion') ||
    event?.type === 'store' ||
    Boolean(event?.storeId) ||
    Boolean(event?.storeLogo)
  ) {
    return 'store';
  }

  return 'event';
};

// Helper: Resolve the proper details route based on item type and category
const resolveDetailsRoute = (event, fallbackCategory = '') => {
  if (!event) return '/home';

  const type = detectCategoryType(event, fallbackCategory);
  const cleanId = getCleanId(event);
  const encodedId = cleanId ? encodeURIComponent(cleanId) : '';

  if (type === 'activity') {
    return encodedId ? `/activities/detail/${encodedId}` : '/activities';
  }
  if (type === 'play') {
    return encodedId ? `/play/venue/${encodedId}` : '/play';
  }
  if (type === 'dining') {
    return encodedId ? `/dining/${encodedId}` : '/dining';
  }
  if (type === 'store') {
    return encodedId ? `/store/${encodedId}` : '/stores';
  }

  // If the event has an explicit route that isn't misrouted to /events for a different category:
  if (event.route && !event.route.startsWith('/events/')) {
    return event.route;
  }

  return encodedId ? `/events/${encodedId}` : '/events';
};

const toExperience = (event, category) => {
  const cleanId = getCleanId(event);
  const route = resolveDetailsRoute(event, category);
  return {
    ...event,
    id: cleanId || event.id || event.eventId,
    rawId: cleanId,
    name: event.name || event.title || event.eventName,
    title: event.title || event.name || event.eventName,
    category: event.category || event.categoryName || category,
    price: typeof event.price === 'number'
      ? event.price
      : Number(String(event.price ?? '').replace(/[^\d.]/g, '')) || undefined,
    rating: event.rating != null ? event.rating : 0.0,
    distance: event.distance,
    location: event.location || event.eventLocation || '',
    route,
    image: event.image || event.images?.[0] || homeBannerImg,
    date: event.date,
    time: event.time,
  };
};

const EventCard = ({ event, sectionTitle }) => {
  const navigate = useNavigate();
  const experience = toExperience(event, sectionTitle);
  const cleanId = getCleanId(event) || getCleanId(experience);
  const targetId = cleanId || event.id || event.eventId || '';
  const destinationRoute = resolveDetailsRoute(event, sectionTitle);
  const displayCategory = event.category || experience.category || "Events";
  const categoryIcon = getCategoryIcon(displayCategory);
  const lowerCat = displayCategory.toLowerCase();
  const detectedType = detectCategoryType(event, sectionTitle);

  const rawRating = Number(event.rating ?? experience.rating ?? 0);
  const displayRating = rawRating > 0 ? rawRating.toFixed(1) : "0.0";

  const rawPrice = event.price || experience.priceText || (experience.price ? `₹${experience.price}` : '');
  const cleanPrice = rawPrice
    ? (String(rawPrice).trim().startsWith('₹') ? String(rawPrice).trim() : `₹${rawPrice}`)
    : (detectedType === 'store' ? 'Special Offers' : '₹499');
  const displayPrice = cleanPrice.includes('onwards') || cleanPrice.includes('/ hr') || cleanPrice.includes('Offers')
    ? cleanPrice
    : `${cleanPrice} onwards`;

  const statusChipText = experience.date
    ? experience.date
    : (lowerCat.includes("activ") || lowerCat.includes("play") || lowerCat.includes("sport") || detectedType === 'store'
      ? "Open Today"
      : "Upcoming");

  const priceLabel = detectedType === 'play'
    ? "STARTING FROM"
    : detectedType === 'activity'
      ? "ENTRY / TICKET"
      : detectedType === 'store'
        ? "STORE OFFER"
        : detectedType === 'dining'
          ? "TABLE RESERVATION"
          : "TICKET PRICE";

  const btnText = event.actionText
    ? event.actionText
    : detectedType === 'play'
      ? "Book Slot"
      : detectedType === 'activity'
        ? "Explore Activity"
        : detectedType === 'store'
          ? "Visit Store"
          : detectedType === 'dining'
            ? "Book Table"
            : "Book Now";

  const handleCardClick = () => {
    if (!targetId && !destinationRoute) return;

    const clean = getCleanId(event) || getCleanId(experience) || targetId;

    const diningData = {
      id: clean,
      eventId: clean,
      eventName: experience.title || event.title || event.eventName || event.name,
      name: experience.title || event.title || event.eventName || event.name,
      title: experience.title || event.title || event.eventName || event.name,
      eventLocation: experience.location || event.eventLocation || event.location || 'Chennai',
      location: experience.location || event.eventLocation || event.location || 'Chennai',
      eventImages: event.images?.length ? event.images : (experience.image ? [experience.image] : []),
      image: experience.image || event.image,
      eventPrice: experience.price || event.price || event.eventPrice,
      price: experience.price || event.price || event.eventPrice,
      rating: Number(experience.rating || event.rating || 0),
      eventTime: experience.time || event.time || event.date || '11:00 AM - 11:30 PM',
      time: experience.time || event.time || event.date || '11:00 AM - 11:30 PM',
      ...(event.state?.diningData || event.diningData || {}),
      ...(event.rawItem || {}),
    };

    const venueData = {
      id: clean,
      venueId: clean,
      name: experience.title || event.title || event.venueName || event.name,
      venueName: experience.title || event.title || event.venueName || event.name,
      title: experience.title || event.title || event.venueName || event.name,
      location: experience.location || event.location || event.address || 'Chennai',
      address: experience.location || event.location || event.address || 'Chennai',
      sport: event.categoryName || event.category || 'Play & Sports',
      sportName: event.categoryName || event.category || 'Play & Sports',
      category: event.category || 'Play & Sports',
      price: experience.price || event.price || 300,
      priceNum: Number(String(experience.price || event.price || 300).replace(/[^\d.]/g, '')) || 300,
      startingPrice: experience.price || event.price || 300,
      rating: Number(experience.rating || event.rating || 0),
      image: experience.image || event.image,
      images: event.images?.length ? event.images : (experience.image ? [experience.image] : []),
      ...(event.venue || {}),
      ...(event.rawItem || {}),
    };

    const activityData = {
      id: clean,
      activityId: clean,
      title: experience.title || event.title || event.name,
      name: experience.title || event.title || event.name,
      category: event.categoryName || event.category || 'Activities',
      categoryName: event.categoryName || event.category || 'Activities',
      venue: experience.location || event.venue || event.location || 'Chennai',
      location: experience.location || event.location || event.venue || 'Chennai',
      price: experience.price || event.price || 499,
      priceLabel: experience.price ? `₹${experience.price} onwards` : 'Free Entry',
      rating: Number(experience.rating || event.rating || 0),
      image: experience.image || event.image,
      images: event.images?.length ? event.images : (experience.image ? [experience.image] : []),
      date: experience.date || event.date || 'Open Today',
      timings: experience.time || event.time || event.timings || '10:00 AM – 07:30 PM',
      ...(event.activity || {}),
      ...(event.rawItem || {}),
    };

    const storeData = {
      id: clean,
      storeId: clean,
      name: experience.title || event.title || event.name,
      storeName: experience.title || event.title || event.name,
      title: experience.title || event.title || event.name,
      category: event.categoryName || event.category || 'Stores',
      storeCategory: event.categoryName || event.category || 'Stores',
      location: experience.location || event.location || 'Chennai',
      storeLocation: experience.location || event.location || 'Chennai',
      image: experience.image || event.image,
      storeLogo: experience.image || event.image,
      rating: Number(experience.rating || event.rating || 0),
      description: event.description || '',
      ...(event.store || {}),
      ...(event.rawItem || {}),
    };

    navigate(destinationRoute, {
      state: {
        experience,
        event,
        diningData,
        venue: venueData,
        activity: activityData,
        store: storeData,
      },
    });
  };

  return (
    <article
      className="home-exp-card"
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') handleCardClick();
      }}
      aria-label={`${experience.title}, ${experience.location}`}
    >
      <div className="home-exp-media">
        <img
          src={experience.image || homeBannerImg}
          alt={experience.title}
          className="home-exp-img"
          loading="lazy"
          onError={(e) => {
            if (e.target.src !== homeBannerImg) {
              e.target.src = homeBannerImg;
            }
          }}
        />
        <div className="home-exp-scrim" aria-hidden="true" />

        <div className="home-exp-top-badges">
          <span className="home-exp-cat-pill">
            <span aria-hidden="true">{categoryIcon}</span>
            <span>{displayCategory}</span>
          </span>
        </div>

        <FavoriteButton
          className="card-favorite-button"
          item={{
            id: `experience:${cleanId}`,
            eventId: cleanId,
            title: experience.title,
            category: displayCategory,
            location: experience.location,
            price: displayPrice,
            rating: displayRating,
            image: experience.image,
            route: destinationRoute,
            state: {
              experience,
              event,
              diningData: event.diningData || event.state?.diningData || event,
              venue: event.venue || event,
              activity: event.activity || event,
              store: event.store || event,
            },
          }}
        />

        <div className="home-exp-media-bottom">
          <span className="home-exp-date-chip">{statusChipText}</span>
          {rawRating > 0 && (
            <span className="home-exp-rating-pill">★ {displayRating}</span>
          )}
        </div>
      </div>

      <div className="home-exp-body">
        <h3 className="home-exp-title" title={experience.title}>
          {experience.title}
        </h3>

        <p className="home-exp-location" title={experience.location || 'Chennai'}>
          <svg
            className="home-exp-pin-icon"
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
          <span>{experience.location || 'Chennai'}</span>
        </p>
      </div>

      <div className="home-exp-footer">
        <div className="home-exp-price-wrap">
          <span className="home-exp-price-label">{priceLabel}</span>
          <span className="home-exp-price-value">{displayPrice}</span>
        </div>
        <button
          type="button"
          className="home-exp-cta-btn"
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation();
            handleCardClick();
          }}
        >
          <span>{btnText}</span>
          <svg
            className="home-exp-cta-arrow"
            width="13"
            height="13"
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

const HorizontalEventSection = ({
  title,
  subtitle,
  events = [],
  loading = false,
  error = '',
  emptyMessage = 'No experiences available right now.',
}) => {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 10);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [events, updateScrollState]);

  const handleScroll = (direction) => {
    const el = scrollRef.current;
    if (!el) return;
    const scrollAmount = Math.max(el.clientWidth * 0.75, 300);
    el.scrollBy({
      left: direction * scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <section className="home-horizontal-section">
      <div className="section-header">
        <div className="section-header-title-wrap">
          <h2>{title}</h2>
          {subtitle && <p className="section-header-subtitle">{subtitle}</p>}
        </div>
        <div className="section-header-actions">
          {events.length > 0 && (
            <div className="scroll-arrows-group">
              <button
                type="button"
                className="scroll-nav-btn prev"
                onClick={() => handleScroll(-1)}
                disabled={!canScrollLeft}
                aria-label={`Scroll ${title} left`}
              >
                <FiChevronLeft />
              </button>
              <button
                type="button"
                className="scroll-nav-btn next"
                onClick={() => handleScroll(1)}
                disabled={!canScrollRight}
                aria-label={`Scroll ${title} right`}
              >
                <FiChevronRight />
              </button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="home-horizontal-scroll">
          {[1, 2, 3, 4, 5].map((skeletonId) => (
            <div key={skeletonId} className="home-horizontal-card-item card-skeleton">
              <div className="skeleton-image" />
              <div className="skeleton-body">
                <div className="skeleton-line title" />
                <div className="skeleton-line subtitle" />
                <div className="skeleton-line price" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length > 0 ? (
        <div className="home-horizontal-scroll" ref={scrollRef}>
          {events.map((event) => (
            <div key={event.id} className="home-horizontal-card-item">
              <EventCard event={event} sectionTitle={title} />
            </div>
          ))}
        </div>
      ) : (
        <div className="home-empty-section">
          <p className="home-empty-status">
            {error || emptyMessage}
          </p>
        </div>
      )}
    </section>
  );
};

const mapHomeEvent = (evt) => {
  if (!evt) return null;
  const resolvedId = evt?.eventId ?? evt?.Id ?? evt?.id ?? '';
  if (!resolvedId) return null;

  let images = [];
  if (Array.isArray(evt?.eventImages)) {
    images = evt.eventImages.filter(Boolean);
  } else if (typeof evt?.eventImages === 'string') {
    images = evt.eventImages.split(/\s+/).filter(Boolean);
  }

  const rawPrice = evt?.eventPrice ?? evt?.price;
  const priceString = String(rawPrice ?? '').trim();
  const priceNum = /\d/.test(priceString)
    ? Number(priceString.replace(/[^\d.]/g, ''))
    : Number.NaN;

  const rawDate = evt?.eventDate || evt?.date || '';
  const formattedDate = rawDate ? formatEventDisplayDate(rawDate) : '';
  const formattedTime = evt?.eventTime ? formatTimeSlot(evt.eventTime) : '';
  const dateText = formattedDate
    ? (formattedTime ? `${formattedDate}, ${formattedTime}` : formattedDate)
    : (evt?.eventDay || '');

  const title = evt?.eventName || evt?.title || evt?.name || 'CitySpace Event';
  const category = evt?.categoryName || evt?.category || 'Events';
  const location = evt?.eventLocation || evt?.location || 'Chennai';
  const rating = evt?.rating != null ? Number(evt.rating) : 0.0;
  const type = detectCategoryType(evt, category);
  const route = resolveDetailsRoute({ ...evt, id: resolvedId, category }, category);

  let actionText = 'Book Now';
  if (type === 'play') actionText = 'Book Slot';
  else if (type === 'activity') actionText = 'Explore Activity';
  else if (type === 'dining') actionText = 'Book Table';
  else if (type === 'store') actionText = 'Visit Store';

  return {
    id: resolvedId,
    eventId: resolvedId,
    rawId: resolvedId,
    title,
    name: title,
    category,
    categoryName: category,
    location,
    price: Number.isFinite(priceNum) ? `₹${priceNum}` : (priceString ? `₹${priceString}` : '₹499'),
    priceValue: Number.isFinite(priceNum) ? priceNum : undefined,
    image: images[0] || evt?.eventImage || evt?.image || evt?.imageUrl || homeBannerImg,
    images: images.length > 0 ? images : [homeBannerImg],
    rating,
    date: dateText,
    time: formattedTime,
    eventDate: rawDate,
    eventDay: evt?.eventDay || '',
    description: evt?.eventDescription || evt?.description || '',
    route,
    type,
    actionText,
    rawItem: evt,
  };
};

export default function CitySpaceHome() {
  const navigate = useNavigate();
  const { selectedLocation, coordinates, detectedLocation } = useLocationContext();
  const [backendData, setBackendData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [requiresAuth, setRequiresAuth] = useState(false);

  const hasCoordinates = coordinates?.latitude != null && coordinates?.longitude != null;
 const hasLocationTarget = Boolean(selectedLocation || detectedLocation || hasCoordinates);
  const isLoading = hasLocationTarget && loading;

  useEffect(() => {
    let active = true;

    const loadHome = async () => {
      setLoading(true);
      setError('');
      setRequiresAuth(false);
      try {
        const homeResult = await fetchHomeData({
         location: selectedLocation || detectedLocation,
          latitude: coordinates?.latitude,
          longitude: coordinates?.longitude,
        });

        if (!active) return;
        setBackendData(homeResult || null);
      } catch (err) {
        if (!active) return;
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          setRequiresAuth(true);
          setError('Please sign in to view personalized experiences from the database.');
        } else {
          setError(
            err?.response?.data?.message ||
            'Unable to load experiences from the backend right now.'
          );
        }
        setBackendData(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    if (hasLocationTarget) {
      loadHome();
    }

    const handleAuthChange = () => {
      loadHome();
    };
    window.addEventListener('auth-change', handleAuthChange);

    return () => {
      active = false;
      window.removeEventListener('auth-change', handleAuthChange);
    };
  }, [selectedLocation, detectedLocation, coordinates?.latitude, coordinates?.longitude, hasLocationTarget]);

 const locationForFiltering = selectedLocation || detectedLocation || 'Chennai';

const activeCity = (() => {
  const location = String(locationForFiltering).trim();
  const extractedCity = extractCityName(location, 'Chennai');

  const locationParts = location
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (
    locationParts.length === 2 &&
    extractedCity.toLowerCase() === locationParts[0].toLowerCase()
  ) {
    return locationParts[1];
  }

  return extractedCity || 'Chennai';
})();

  const filterHomeList = useCallback((list) => {
    if (!Array.isArray(list)) return [];
    const seenIds = new Set();
    return list
      .map(mapHomeEvent)
      .filter((event) => {
        if (
          !event ||
          !event.id ||
          !event.title ||
          !matchesCityLocation(event.location || event.eventLocation, activeCity)
        ) {
          return false;
        }

        const id = String(event.id);
        if (seenIds.has(id)) return false;
        seenIds.add(id);
        return true;
      });
  }, [activeCity]);

  // Home page sections use the aggregated backend response as their single source of truth.
  const baseOverall = useMemo(() => filterHomeList(backendData?.overallEvents), [backendData?.overallEvents, filterHomeList]);
  const basePopular = useMemo(() => filterHomeList(backendData?.popularEvents), [backendData?.popularEvents, filterHomeList]);
  const baseUpcoming = useMemo(() => filterHomeList(backendData?.upcomingEvents), [backendData?.upcomingEvents, filterHomeList]);
  const baseWeekend = useMemo(() => filterHomeList(backendData?.weekendEvents), [backendData?.weekendEvents, filterHomeList]);
  const baseRecommended = useMemo(() => filterHomeList(backendData?.recommendedEvents), [backendData?.recommendedEvents, filterHomeList]);

  const overallEvents = baseOverall;
  const popularEvents = basePopular;
  const upcomingEvents = baseUpcoming;
  const weekendEvents = baseWeekend;
  const recommendedEvents = baseRecommended;

  return (
    <div className="cityspace-home">
      {/* Hero Banner */}
      <CategoryHeroBanner category="home" image={homeBannerImg} />

      <main>
        {requiresAuth && (
          <div
            role="status"
            style={{
              maxWidth: '1200px',
              margin: '16px auto 0',
              padding: '12px 18px',
              borderRadius: '12px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span>{error}</span>
            <Link to="/signin" style={{ fontWeight: 700, textDecoration: 'underline' }}>
              Sign In
            </Link>
          </div>
        )}

        {/* 1. Overall Events (Mixed across all categories in activeCity) */}
        <HorizontalEventSection
          title="Overall Events"
          events={overallEvents}
          loading={isLoading}
          error={error}
          emptyMessage={`No overall experiences found in ${activeCity}.`}
        />

        {/* 2. Popular Events (Ranked and sorted strictly descending by rating) */}
        <HorizontalEventSection
          title="Popular Events"
          events={popularEvents}
          loading={isLoading}
          error={error}
          emptyMessage={`No popular events available in ${activeCity} right now.`}
        />

        {/* 3. Upcoming Events (Scheduled from today over the next month) */}
        <HorizontalEventSection
          title="Upcoming Events"
          events={upcomingEvents}
          loading={isLoading}
          error={error}
        />

        {/* 4. Weekend Events (Top-rated Saturday & Sunday happenings) */}
        <HorizontalEventSection
          title="Weekend Events"
          subtitle={`Top-rated Saturday & Sunday happenings in ${activeCity}`}
          events={weekendEvents}
          loading={isLoading}
          error={error}
          emptyMessage={`No weekend events found in ${activeCity} for the upcoming weekend.`}
        />

        {/* 5. Recommended Events (Most visited and handpicked experiences across categories) */}
        <HorizontalEventSection
          title="Recommended Events"
          events={recommendedEvents}
          loading={isLoading}
          error={error}
        />
      </main>
      <Footer />
    </div>
  );
}
