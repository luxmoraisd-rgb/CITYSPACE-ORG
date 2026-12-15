import { useState, useEffect, useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { FiBell, FiCheck, FiHeart, FiSearch, FiTrash2, FiUser, FiX } from "react-icons/fi";
import LocationModal from "./Navigation";
import { getFavorites, fetchBackendFavorites, removeBackendFavorite } from "../../utils/favorites";
import { resolveProfilePicture } from "../../utils/profilePicture";
import { getCachedGoogleProfile } from "../../utils/googleProfileCache";
import { useLocationContext } from "./LocationContext";
import axiosInstance from "../../api/axios";
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification as deleteNotificationApi,
} from "../../api/notificationApi";
import cityspaceLogo from "../../Assets/Group 2.png";
import "./Navbar.css";

const AUTH_KEY = "cityspace_user";

const resolveSearchItemRoute = (item) => {
  const id = encodeURIComponent(item?.id || "");
  const type = String(item?.type || "").toUpperCase();

  if (type === "STORE") return `/store/${id}`;
  if (type === "EVENT") return `/events/${id}`;
  if (type === "PLAY") return `/play/venue/${id}`;
  if (type === "ACTIVITY") return `/activities/detail/${id}`;
  if (type === "DINING") return `/dining/${id}`;

  return "/home";
};

const getStoredUser = () => {
  try {
    const value = localStorage.getItem(AUTH_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

const Navbar = () => {
  const {
    selectedLocation,
    setSelectedLocation,
    setCoordinates,
    detectedLocation,
    setDetectedLocation,
  } = useLocationContext();
  const [currentUser, setCurrentUser] = useState(getStoredUser());
  const wishlistUserId =
    currentUser?.userId || currentUser?.user?.userId || currentUser?.id || currentUser?.email;
  const [failedAvatarImage, setFailedAvatarImage] = useState(null);
  const [locationStatus, setLocationStatus] = useState("");
  const isLoggedIn = Boolean(currentUser);
  const cachedProfile = getCachedGoogleProfile(currentUser?.email);
  const avatarImage = resolveProfilePicture(
    currentUser?.profilePicture || currentUser?.picture || currentUser?.photoURL || currentUser?.imageUrl || cachedProfile?.picture || cachedProfile?.profilePicture
  );
  const authToken = currentUser?.token || currentUser?.accessToken || currentUser?.jwt;
  const [activePanel, setActivePanel] = useState(null);
  const [favorites, setCurrentFavorites] = useState(getFavorites);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchRendered, setIsSearchRendered] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchPage, setSearchPage] = useState(0);
  const [searchResults, setSearchResults] = useState([]);
  const [searchMeta, setSearchMeta] = useState({
    page: 0,
    totalPages: 0,
    totalElements: 0,
    hasNext: false,
    message: "",
  });
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const searchInputRef = useRef(null);
  const searchBoxRef = useRef(null);
  const dropdownRef = useRef(null);
  const locationRequestIdRef = useRef(0);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const getNavLinkClass = (isActive, additionalPaths = []) => {
    const matchesAdditionalPath = additionalPaths.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`)
    );
    return isActive || matchesAdditionalPath ? "nav-link active" : "nav-link";
  };

  useEffect(() => {
    if (isSearchOpen) {
      setIsSearchRendered(true);
      searchInputRef.current?.focus();
      return undefined;
    }

    const closeTimer = window.setTimeout(() => setIsSearchRendered(false), 180);
    return () => window.clearTimeout(closeTimer);
  }, [isSearchOpen]);

  useEffect(() => {
    const handleOutsideSearchClick = (event) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideSearchClick);
    return () => document.removeEventListener("mousedown", handleOutsideSearchClick);
  }, []);

  const executeGlobalSearch = async (trimmedKeyword, pageNumber, signal) => {
    const { data } = await axiosInstance.get("/user/search", {
      params: {
        keyword: trimmedKeyword.slice(0, 50),
        page: pageNumber,
        size: 10,
      },
      signal,
    });
    const results = Array.isArray(data?.results) ? data.results : [];
    const meta = {
      page: data?.page ?? pageNumber,
      totalPages: data?.totalPages ?? 0,
      totalElements: data?.totalElements ?? results.length,
      hasNext: Boolean(data?.hasNext),
      message: data?.message || (results.length > 0 ? "" : "No results found"),
    };
    return { results, meta };
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    const emptyMeta = {
      page: 0,
      totalPages: 0,
      totalElements: 0,
      hasNext: false,
      message: "",
    };

    if (!isSearchOpen || !trimmed) {
      setSearchResults([]);
      setSearchMeta(emptyMeta);
      setIsSearching(false);
      setSearchError("");
      return undefined;
    }

    if (!/[a-zA-Z0-9]/.test(trimmed)) {
      setSearchResults([]);
      setSearchMeta(emptyMeta);
      setIsSearching(false);
      setSearchError("Please enter a valid search keyword");
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    setIsSearching(true);
    setSearchError("");

    const timer = window.setTimeout(async () => {
      try {
        const { results, meta } = await executeGlobalSearch(trimmed, searchPage, controller.signal);
        if (!active) return;
        setSearchResults(results);
        setSearchMeta(meta);
      } catch (err) {
        if (!active || err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
          return;
        }
        setSearchResults([]);
        setSearchError(err?.response?.data?.message || "Unable to search right now.");
      } finally {
        if (active) setIsSearching(false);
      }
    }, 250);

    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [isSearchOpen, searchQuery, searchPage]);

  const clearSearch = () => {
    setSearchQuery("");
    setSearchPage(0);
    setSearchResults([]);
    setSearchError("");
    setIsSearchOpen(false);
  };

  const handleSelectSearchResult = (item) => {
    clearSearch();
    navigate(resolveSearchItemRoute(item));
  };

  const handleSearchSubmit = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    if (searchResults.length > 0) {
      handleSelectSearchResult(searchResults[0]);
      return;
    }

    if (!/[a-zA-Z0-9]/.test(trimmed)) {
      setSearchError("Please enter a valid search keyword");
      return;
    }

    setIsSearching(true);
    setSearchError("");
    try {
      const { results, meta } = await executeGlobalSearch(trimmed, 0);
      setSearchResults(results);
      setSearchMeta(meta);
      if (results.length > 0) {
        handleSelectSearchResult(results[0]);
      }
    } catch (err) {
      setSearchResults([]);
      setSearchError(err?.response?.data?.message || "Unable to search right now.");
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    const syncAuthState = () => {
      setCurrentUser(getStoredUser());
    };

    syncAuthState();
    window.addEventListener("storage", syncAuthState);
    window.addEventListener("auth-change", syncAuthState);

    return () => {
      window.removeEventListener("storage", syncAuthState);
      window.removeEventListener("auth-change", syncAuthState);
    };
  }, []);

  useEffect(() => {
    fetchBackendFavorites()
      .then(setCurrentFavorites)
      .catch((error) => console.error('Could not sync wishlist:', error));
  }, [wishlistUserId]);

  useEffect(() => {
    if (!authToken) return undefined;

    let active = true;

    const loadProfilePicture = async () => {
      try {
        const { data: profile } = await axiosInstance.get("/auth/profile", {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!active) return;

        const stored = getStoredUser();
        const storedToken = stored?.token || stored?.accessToken || stored?.jwt;
        if (!stored || storedToken !== authToken) return;

        const cached = getCachedGoogleProfile(stored.email);
        const resolvedPic =
          profile?.profilePicture ||
          profile?.picture ||
          profile?.photoURL ||
          stored.profilePicture ||
          stored.picture ||
          stored.photoURL ||
          stored.imageUrl ||
          cached?.picture ||
          cached?.profilePicture;

        if (!resolvedPic) return;

        const updatedUser = {
          ...stored,
          profilePicture: resolvedPic,
          picture: resolvedPic,
        };
        localStorage.setItem(AUTH_KEY, JSON.stringify(updatedUser));
        setCurrentUser(updatedUser);
      } catch (error) {
        console.error("Could not load the profile picture for the header:", error);
      }
    };

    loadProfilePicture();
    return () => {
      active = false;
    };
  }, [authToken]);

  const fetchCurrentLocation = () => {
    const requestId = ++locationRequestIdRef.current;

    if (!navigator.geolocation) {
      setLocationStatus("Location unavailable");
      return;
    }

    setLocationStatus("Detecting location...");

    const handlePosition = async ({ coords }) => {
      if (requestId !== locationRequestIdRef.current) return;

      console.log("Latitude:", coords.latitude, "Longitude:", coords.longitude);
      setCoordinates({ latitude: coords.latitude, longitude: coords.longitude });
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}`
        );

        if (!response.ok) throw new Error("Unable to find location");

        const data = await response.json();
        if (requestId !== locationRequestIdRef.current) return;

        const address = data.address || {};
        const area =
          address.neighbourhood ||
          address.suburb ||
          address.city_district ||
          address.quarter;
        const city =
          address.city || address.town || address.village || address.municipality;

        const resolvedLocation =
          area && city && area.toLowerCase() !== city.toLowerCase()
            ? `${area}, ${city}`
            : area || city || address.state || "Current location";

        setDetectedLocation(resolvedLocation);
        setLocationStatus("");
      } catch {
        if (requestId !== locationRequestIdRef.current) return;
        setDetectedLocation("Current location");
        setLocationStatus("");
      }
    };

    navigator.geolocation.getCurrentPosition(
      handlePosition,
      () => {
        if (requestId !== locationRequestIdRef.current) return;
        setLocationStatus("Location unavailable");
      },
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 10000 }
    );
  };

  useEffect(() => {
    const syncFavorites = () => setCurrentFavorites(getFavorites());
    window.addEventListener("favorites-change", syncFavorites);
    window.addEventListener("storage", syncFavorites);
    return () => {
      window.removeEventListener("favorites-change", syncFavorites);
      window.removeEventListener("storage", syncFavorites);
    };
  }, []);

  // ==========================================
  // FETCH NOTIFICATIONS FROM BACKEND
  // ==========================================
  useEffect(() => {
    if (!authToken) return;

    let cancelled = false;
    setNotificationsLoading(true);

    fetchNotifications(0, 20)
      .then((data) => {
        if (cancelled) return;
        const list = (data?.notifications || []).map((n) => ({
          id: n.notificationId,
          title: n.title,
          message: n.message,
          createdAt: n.createdAt,
          read: n.isRead,
          notificationType: n.notificationType,
          referenceId: n.referenceId,
        }));
        setNotifications(list);
      })
      .catch(() => {
        if (!cancelled) setNotifications([]);
      })
      .finally(() => {
        if (!cancelled) setNotificationsLoading(false);
      });

    return () => { cancelled = true; };
  }, [authToken]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setActivePanel(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const togglePanel = (panel) => {
    setActivePanel((current) => (current === panel ? null : panel));
  };

  const handleLogin = () => {
    setActivePanel(null);
    navigate("/signin");
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_KEY);
    setCurrentUser(null);
    setActivePanel(null);
    setNotifications([]);
    window.dispatchEvent(new Event("auth-change"));
    navigate("/signin");
  };

  const openFavoritesPage = () => {
    setActivePanel(null);
    navigate("/favorites");
  };

  const openFavoriteItem = (favorite) => {
    setActivePanel(null);
    if (favorite.route) {
      navigate(favorite.route, { state: favorite.state });
    } else if (favorite.eventId) {
      navigate(`/activities/detail/${favorite.eventId}`, { state: favorite.state });
    } else {
      navigate("/favorites");
    }
  };

  const removeFavorite = async (event, favoriteId) => {
    event.stopPropagation();
    try {
      await removeBackendFavorite({ id: favoriteId });
    } catch (error) {
      console.error('Could not remove wishlist item:', error);
    }
  };

  // Mark single notification as read (backend + local state)
  const markNotificationRead = async (notificationId) => {
    setNotifications(
      notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      )
    );
    try {
      await markNotificationAsRead(notificationId);
    } catch {
      // Revert on failure
      setNotifications(
        notifications.map((n) =>
          n.id === notificationId ? { ...n, read: false } : n
        )
      );
    }
  };

  // Mark all notifications as read (backend + local state)
  const markAllNotificationsRead = async () => {
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
    try {
      await markAllNotificationsAsRead();
    } catch {
      // Silently fail – optimistic update stays
    }
  };

  // Delete single notification (backend + local state)
  const removeNotification = async (notificationId) => {
    setNotifications(notifications.filter((n) => n.id !== notificationId));
    try {
      await deleteNotificationApi(notificationId);
    } catch {
      // Silently fail – optimistic update stays
    }
  };

  const unreadCount = notifications.filter((notification) => !notification.read).length;

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <NavLink to="/home" className="logo" aria-label="cityspace" style={{ textDecoration: 'none', cursor: 'pointer' }}>
          <img src={cityspaceLogo} alt="Cityspace" className="navbar-logo-img" />
        </NavLink>
        <button
          className="location"
          type="button"
          onClick={() => setIsLocationOpen(true)}
        >
          <svg
            className="location-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{selectedLocation || detectedLocation || locationStatus || "Chennai"}</span>
        </button>
      </div>

      <div className="navbar-center">
        <NavLink to="/home" end className={({ isActive }) => getNavLinkClass(isActive)}>
          Home
        </NavLink>
        <NavLink to="/dining" className={({ isActive }) => getNavLinkClass(isActive)}>
          Dining
        </NavLink>
        <NavLink to="/events" className={({ isActive }) => getNavLinkClass(isActive, ["/artists", "/artist"])}>
          Events
        </NavLink>
        <NavLink to="/stores" className={({ isActive }) => getNavLinkClass(isActive, ["/store", "/store-category", "/checkout"])}>
          Stores
        </NavLink>
        <NavLink to="/activities" className={({ isActive }) => getNavLinkClass(isActive)}>
          Activities
        </NavLink>
        <NavLink to="/play" className={({ isActive }) => getNavLinkClass(isActive, ["/playscreen", "/sporting-events"])}>
          Play
        </NavLink>
      </div>

      <div className="navbar-right">
        <div ref={searchBoxRef} className={`search-box ${isSearchOpen ? "is-open" : ""}`}>
          <button
            className="search-toggle"
            type="button"
            aria-label={isSearchOpen ? "Close search" : "Open search"}
            aria-expanded={isSearchOpen}
            title={isSearchOpen ? "Close search" : "Search"}
            onClick={() => setIsSearchOpen((isOpen) => !isOpen)}
          >
            <FiSearch aria-hidden="true" />
          </button>
          {isSearchRendered && (
            <>
              <input
                ref={searchInputRef}
                type="text"
                enterKeyHint="search"
                maxLength={50}
                placeholder="Search experiences"
                aria-label="Search experiences"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setSearchPage(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setIsSearchOpen(false);
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleSearchSubmit();
                  }
                }}
              />
              {searchQuery && (
                <button
                  className="search-close"
                  type="button"
                  aria-label="Close search"
                  title="Close search"
                  onClick={clearSearch}
                >
                  <FiX aria-hidden="true" />
                </button>
              )}
              {isSearchOpen && searchQuery.trim() && (
                <div className="search-results-dropdown" role="listbox" aria-label="Search results">
                  {isSearching ? (
                    <div className="search-result-state">Searching experiences...</div>
                  ) : searchError ? (
                    <div className="search-result-state is-error">{searchError}</div>
                  ) : searchResults.length === 0 ? (
                    <div className="search-result-state">{searchMeta.message || "No results found"}</div>
                  ) : (
                    <>
                      <ul className="search-results-list">
                        {searchResults.map((item) => (
                          <li key={`${item.type || "ITEM"}-${item.id}`}>
                            <button
                              type="button"
                              className="search-result-item"
                              onClick={() => handleSelectSearchResult(item)}
                            >
                              <span className="search-result-name">{item.name}</span>

{item.location && (
  <span className="search-result-location">
    {item.location}
  </span>
)}
                            </button>
                          </li>
                        ))}
                      </ul>
                      {searchMeta.totalPages > 1 && (
                        <div className="search-results-pagination">
                          <button
                            type="button"
                            className="search-page-btn"
                            disabled={searchMeta.page <= 0}
                            onClick={() => setSearchPage((p) => Math.max(0, p - 1))}
                          >
                            Prev
                          </button>
                          <span className="search-page-info">
                            Page {searchMeta.page + 1} of {searchMeta.totalPages}
                          </span>
                          <button
                            type="button"
                            className="search-page-btn"
                            disabled={!searchMeta.hasNext}
                            onClick={() => setSearchPage((p) => p + 1)}
                          >
                            Next
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="navbar-actions" ref={dropdownRef}>
          <button
            className={`navbar-icon-button ${activePanel === "favorites" ? "is-active" : ""}`}
            type="button"
            aria-label={`Favorites${favorites.length ? `, ${favorites.length} saved` : ""}`}
            aria-expanded={activePanel === "favorites"}
            title="Favorites"
            onClick={() => togglePanel("favorites")}
          >
            <FiHeart aria-hidden="true" />
            {favorites.length > 0 && <span className="navbar-count">{favorites.length}</span>}
          </button>
          <button
            className={`navbar-icon-button ${activePanel === "notifications" ? "is-active" : ""}`}
            type="button"
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
            aria-expanded={activePanel === "notifications"}
            title="Notifications"
            onClick={() => togglePanel("notifications")}
          >
            <FiBell aria-hidden="true" />
            {unreadCount > 0 && <span className="navbar-count notification-count">{unreadCount}</span>}
          </button>

          <div className="profile-wrapper">
            <button
              className="profile-btn"
              type="button"
              aria-label={isLoggedIn ? "Open profile menu" : "Sign in"}
              aria-expanded={activePanel === "profile"}
              onClick={() => togglePanel("profile")}
              title={currentUser ? currentUser.email || "User Profile" : "Sign In"}
            >
              {isLoggedIn ? (
                avatarImage && failedAvatarImage !== avatarImage ? (
                  <img
                    className="profile-avatar-image"
                    src={avatarImage}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setFailedAvatarImage(avatarImage)}
                  />
                ) : (
                  <FiUser className="profile-avatar-placeholder" aria-hidden="true" />
                )
              ) : (
                <FiUser className="profile-avatar-placeholder" aria-hidden="true" />
              )}
            </button>

            {activePanel === "profile" && (
              <div className="profile-dropdown">
                {isLoggedIn ? (
                  <>
                    <button
                      className="dropdown-item"
                      type="button"
                      onClick={() => {
                        setActivePanel(null);
                        navigate("/profile");
                      }}
                    >
                      Profile
                    </button>
                    <button
                      className="dropdown-item logout"
                      type="button"
                      onClick={handleLogout}
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <button className="dropdown-item" type="button" onClick={handleLogin}>
                    Sign In
                  </button>
                )}
              </div>
            )}
          </div>

          {activePanel === "favorites" && (
            <section className="navbar-popover" aria-label="Saved experiences">
              <div className="popover-heading">
                <div className="favorites-popover-title">
                  <FiHeart aria-hidden="true" />
                  <span>Wishlist</span>
                </div>
                <button className="popover-close" type="button" aria-label="Close favorites" onClick={() => setActivePanel(null)}>
                  <FiX aria-hidden="true" />
                </button>
              </div>
              {favorites.length ? (
                <div className="popover-list">
                  {favorites.map((favorite) => (
                    <article className="favorite-entry" key={favorite.id}>
                      <div
                        className="favorite-entry-open"
                        role="button"
                        tabIndex={0}
                        onClick={() => openFavoriteItem(favorite)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openFavoriteItem(favorite);
                          }
                        }}
                        style={{ cursor: "pointer" }}
                      >
                        {favorite.image && <img src={favorite.image} alt="" />}
                        <span>
                          <strong>{favorite.title}</strong>
                          <small>{[favorite.category, favorite.location].filter(Boolean).join(" · ")}</small>
                        </span>
                      </div>
                      <button
                        className="entry-action"
                        type="button"
                        aria-label={`Remove ${favorite.title} from favorites`}
                        title="Remove from favorites"
                        onClick={(event) => removeFavorite(event, favorite.id)}
                      >
                        <FiX aria-hidden="true" />
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="popover-empty">No saved experiences yet.</p>
              )}
              <div className="favorites-view-all-footer">
                <button className="favorites-view-all" type="button" onClick={openFavoritesPage}>
                  View all favorites
                </button>
              </div>
            </section>
          )}

          {activePanel === "notifications" && (
            <section className="navbar-popover" aria-label="Notifications">
              <div className="popover-heading">
                <div>
                  <h2>Notifications</h2>
                  <span>{unreadCount ? `${unreadCount} unread` : "You're all caught up"}</span>
                </div>
                <button className="popover-close" type="button" aria-label="Close notifications" onClick={() => setActivePanel(null)}>
                  <FiX aria-hidden="true" />
                </button>
              </div>
              {notificationsLoading ? (
                <p className="popover-empty">Loading notifications...</p>
              ) : notifications.length ? (
                <>
                  <div className="popover-tools">
                    <button type="button" onClick={markAllNotificationsRead} disabled={!unreadCount}>
                      <FiCheck aria-hidden="true" /> Mark all read
                    </button>
                    <button type="button" onClick={() => setNotifications([])}>
                      <FiTrash2 aria-hidden="true" /> Clear all
                    </button>
                  </div>
                  <div className="popover-list notification-list">
                    {notifications.map((notification) => (
                      <article className={`notification-entry ${notification.read ? "is-read" : ""}`} key={notification.id}>
                        <button className="notification-entry-open" type="button" onClick={() => markNotificationRead(notification.id)}>
                          <span className="notification-dot" aria-hidden="true" />
                          <span>
                            <strong>{notification.title}</strong>
                            <small>{notification.message}</small>
                            <time>{new Date(notification.createdAt).toLocaleDateString()}</time>
                          </span>
                        </button>
                        <button
                          className="entry-action"
                          type="button"
                          aria-label={`Dismiss ${notification.title}`}
                          title="Dismiss notification"
                          onClick={() => removeNotification(notification.id)}
                        >
                          <FiX aria-hidden="true" />
                        </button>
                      </article>
                    ))}
                  </div>
                </>
              ) : (
                <p className="popover-empty">No notifications.</p>
              )}
            </section>
          )}
        </div>
      </div>
      {isLocationOpen && (
        <LocationModal
          onClose={() => setIsLocationOpen(false)}
          onSelectCity={(city) => {
            locationRequestIdRef.current += 1;
            setSelectedLocation(city);
            setDetectedLocation("");
            setLocationStatus("");
            setCoordinates({ latitude: null, longitude: null });
            try {
              localStorage.setItem("cityspace_selected_location", city);
              window.dispatchEvent(new CustomEvent("cityspace_location_changed", { detail: city }));
            } catch {}
          }}
          onUseCurrentLocation={() => {
            setSelectedLocation("");
            setDetectedLocation("");
            fetchCurrentLocation();
          }}
        />
      )}
    </nav>
  );
};

export default Navbar;