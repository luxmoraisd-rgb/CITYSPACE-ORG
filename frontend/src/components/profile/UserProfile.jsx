import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiCamera,
  FiEdit2,
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiCalendar,
  FiShield,
  FiHeart,
  FiCheckCircle,
  FiBell,
  FiLock,
  FiExternalLink,
  FiX,
  FiAlertCircle,
  FiTrash2,
  FiMaximize2,
  FiZoomIn,
} from "react-icons/fi";
import axiosInstance from "../../api/axios";
import { resolveProfilePicture } from "../../utils/profilePicture";
import { getCachedGoogleProfile } from "../../utils/googleProfileCache";
import { getFavorites } from "../../utils/favorites";
import { useLocationContext } from "../home/LocationContext";
import { extractCityName } from "../../utils/location";
import "./UserProfile.css";

const AUTH_KEY = "cityspace_user";
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY) || "null");
  } catch {
    return null;
  }
};

const readImageAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });

function UserProfile() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { selectedLocation, detectedLocation } = useLocationContext?.() || {};
  const activeCity = extractCityName(selectedLocation || detectedLocation || "Chennai", "Chennai") || "Chennai";

  const [user, setUser] = useState(getStoredUser);
  const [joinedDate] = useState(() =>
    new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  );
  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("personal");
  const [failedProfilePicture, setFailedProfilePicture] = useState(null);
  const [selectedProfilePicture, setSelectedProfilePicture] = useState("");

  // Edit states
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneDraft, setPhoneDraft] = useState("");
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [emailDraft, setEmailDraft] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);

  // Loading & feedback states
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemovingPhoto, setIsRemovingPhoto] = useState(false);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [showPhotoPreview, setShowPhotoPreview] = useState(false);
  const [isSavingName, setIsSavingName] = useState(false);
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [isSendingEmailOtp, setIsSendingEmailOtp] = useState(false);
  const [isVerifyingEmail, setIsVerifyingEmail] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Notification toggles
  const [notifyWhatsApp, setNotifyWhatsApp] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyPromos, setNotifyPromos] = useState(false);

  // Favorites
  const [favoritesList, setFavoritesList] = useState([]);

  const handleAuthenticationError = useCallback(
    (requestError) => {
      if (requestError.response?.status !== 401) return false;

      localStorage.removeItem(AUTH_KEY);
      setUser(null);
      window.dispatchEvent(new Event("auth-change"));
      navigate("/signin", { replace: true });
      return true;
    },
    [navigate]
  );

  useEffect(() => {
    const syncFavs = () => setFavoritesList(getFavorites() || []);
    syncFavs();
    window.addEventListener("favorites-change", syncFavs);
    window.addEventListener("storage", syncFavs);
    return () => {
      window.removeEventListener("favorites-change", syncFavs);
      window.removeEventListener("storage", syncFavs);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showPhotoPreview) {
          setShowPhotoPreview(false);
        } else if (showRemoveConfirm && !isRemovingPhoto) {
          setShowRemoveConfirm(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPhotoPreview, showRemoveConfirm, isRemovingPhoto]);

  useEffect(() => {
    if (!user?.token) {
      navigate("/signin", { replace: true });
      return;
    }

    let isActive = true;
    axiosInstance
      .get("/auth/profile", {
        headers: { Authorization: `Bearer ${user.token}` },
      })
      .then(({ data }) => {
        if (isActive) {
          setProfile(data);
          setNameDraft(data.name || "");
          setEmailDraft(data.email || "");
          setPhoneDraft(data.phone || "");
        }
      })
      .catch((requestError) => {
        if (isActive) {
          if (handleAuthenticationError(requestError)) return;
          console.error("Could not load the signed-in user profile:", requestError);
          // Fall back to stored local user so profile always displays smoothly
          const fallbackUser = getStoredUser() || {};
          setProfile(fallbackUser);
          setNameDraft(fallbackUser.name || "");
          setEmailDraft(fallbackUser.email || "");
          setPhoneDraft(fallbackUser.phone || "");
        }
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [handleAuthenticationError, navigate, user?.token]);

  const showSuccessToast = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 4000);
  };

  const handleImageSelection = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please choose a PNG, JPEG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("Please choose an image smaller than 2 MB.");
      return;
    }

    setError("");
    try {
      const profilePicture = await readImageAsDataUrl(file);
      setSelectedProfilePicture(profilePicture);
      setFailedProfilePicture(null);
    } catch (selectionError) {
      console.error("Could not prepare the selected profile picture:", selectionError);
      setError(selectionError.message || "Could not read the selected image.");
    }
  };

  const handleSaveProfilePicture = async () => {
    if (!selectedProfilePicture) return;

    setError("");
    setIsUploading(true);
    try {
      const { data } = await axiosInstance.put(
        "/auth/profile",
        { profilePicture: selectedProfilePicture },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setProfile((prev) => ({ ...prev, ...data }));
      setSelectedProfilePicture("");

      const updatedUser = { ...user, ...data };
      localStorage.setItem(AUTH_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);
      window.dispatchEvent(new Event("auth-change"));
      showSuccessToast("Profile picture updated successfully!");
    } catch (uploadError) {
      if (handleAuthenticationError(uploadError)) return;
      console.error("Could not update the profile picture:", uploadError);
      setError(
        uploadError.response?.data?.message ||
          uploadError.message ||
          "Unable to update your profile picture."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveProfilePicture = async () => {
    setError("");
    setIsRemovingPhoto(true);
    try {
      const { data } = await axiosInstance.put(
        "/auth/profile",
        { profilePicture: "" },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );

      setProfile((prev) => ({
        ...prev,
        ...data,
        profilePicture: null,
        picture: null,
        photoURL: null,
        imageUrl: null,
      }));
      setSelectedProfilePicture("");
      setFailedProfilePicture(null);

      const updatedUser = {
        ...user,
        ...data,
        profilePicture: null,
        picture: null,
        photoURL: null,
        imageUrl: null,
      };
      localStorage.setItem(AUTH_KEY, JSON.stringify(updatedUser));

      try {
        const cached = JSON.parse(localStorage.getItem("cityspace_google_profile") || "null");
        if (cached) {
          cached.picture = null;
          cached.profilePicture = null;
          localStorage.setItem("cityspace_google_profile", JSON.stringify(cached));
        }
      } catch {
        // ignore
      }

      setUser(updatedUser);
      window.dispatchEvent(new Event("auth-change"));
      setShowRemoveConfirm(false);
      showSuccessToast("Profile photo removed successfully!");
    } catch (removeError) {
      if (handleAuthenticationError(removeError)) return;
      console.error("Could not remove profile picture:", removeError);
      setError(
        removeError.response?.data?.message ||
          removeError.message ||
          "Unable to remove your profile picture."
      );
    } finally {
      setIsRemovingPhoto(false);
    }
  };

  const handleSaveName = async () => {
    const name = nameDraft.trim();
    if (!name) {
      setError("Name cannot be empty.");
      return;
    }
    if (name.length > 100) {
      setError("Name must be 100 characters or fewer.");
      return;
    }

    setError("");
    setIsSavingName(true);
    try {
      const { data } = await axiosInstance.put(
        "/auth/profile",
        { name },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setProfile((prev) => ({ ...prev, ...data }));
      setNameDraft(data.name || nameDraft);
      setIsEditingName(false);

      const updatedUser = { ...user, ...data };
      localStorage.setItem(AUTH_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);
      window.dispatchEvent(new Event("auth-change"));
      showSuccessToast("Name updated successfully!");
    } catch (updateError) {
      if (handleAuthenticationError(updateError)) return;
      console.error("Could not update the profile name:", updateError);
      setError(
        updateError.response?.data?.message ||
          updateError.message ||
          "Unable to update your name."
      );
    } finally {
      setIsSavingName(false);
    }
  };

  const handleSavePhone = async () => {
    const phone = phoneDraft.trim();
    if (!/^\d{10}$/.test(phone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setError("");
    setIsSavingPhone(true);
    try {
      const { data } = await axiosInstance.put(
        "/auth/profile",
        { phone },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setProfile((prev) => ({ ...prev, ...data }));
      setPhoneDraft(data.phone || phoneDraft);
      setIsEditingPhone(false);

      const updatedUser = { ...user, ...data };
      localStorage.setItem(AUTH_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);
      window.dispatchEvent(new Event("auth-change"));
      showSuccessToast("Phone number saved successfully!");
    } catch (updateError) {
      if (handleAuthenticationError(updateError)) return;
      console.error("Could not update phone number:", updateError);
      setError(
        updateError.response?.data?.message ||
          updateError.message ||
          "Unable to update your phone number."
      );
    } finally {
      setIsSavingPhone(false);
    }
  };

  const handleRequestEmailChange = async () => {
    const email = emailDraft.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setError("");
    setIsSendingEmailOtp(true);
    try {
      await axiosInstance.post(
        "/auth/profile/email/request",
        { email },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setEmailOtpSent(true);
      setEmailOtp("");
      showSuccessToast(`Verification code sent to ${email}`);
    } catch (requestError) {
      if (handleAuthenticationError(requestError)) return;
      console.error("Could not request email change verification:", requestError);
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to send verification code."
      );
    } finally {
      setIsSendingEmailOtp(false);
    }
  };

  const handleVerifyEmailChange = async () => {
    if (!/^\d{6}$/.test(emailOtp.trim())) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setError("");
    setIsVerifyingEmail(true);
    try {
      const { data } = await axiosInstance.post(
        "/auth/profile/email/verify",
        { otp: emailOtp.trim() },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      const updatedUser = { ...user, ...data.profile, token: data.token };
      setProfile(data.profile);
      setUser(updatedUser);
      setEmailDraft(data.profile.email || "");
      setIsEditingEmail(false);
      setEmailOtpSent(false);
      setEmailOtp("");
      localStorage.setItem(AUTH_KEY, JSON.stringify(updatedUser));
      window.dispatchEvent(new Event("auth-change"));
      showSuccessToast("Email verified and updated successfully!");
    } catch (verifyError) {
      if (handleAuthenticationError(verifyError)) return;
      console.error("Could not verify new email address:", verifyError);
      setError(
        verifyError.response?.data?.message ||
          verifyError.message ||
          "Unable to verify the email code."
      );
    } finally {
      setIsVerifyingEmail(false);
    }
  };

  if (isLoading) {
    return (
      <main className="cs-profile-container">
        <div className="cs-profile-loading">
          <div className="cs-profile-spinner" />
          <p>Loading your profile...</p>
        </div>
      </main>
    );
  }

  const activeProfile = profile || user || {};
  const cachedProfile = getCachedGoogleProfile(activeProfile?.email);
  const activePhotoSource =
    selectedProfilePicture ||
    activeProfile.profilePicture ||
    activeProfile.picture ||
    activeProfile.photoURL ||
    activeProfile.imageUrl ||
    (activeProfile.profilePicture === undefined ? cachedProfile?.picture || cachedProfile?.profilePicture : null);

  const profilePicture = resolveProfilePicture(activePhotoSource);
  const hasSavedPhoto = Boolean(
    !selectedProfilePicture &&
    profilePicture &&
    failedProfilePicture !== profilePicture
  );

  const displayName = activeProfile.name || (activeProfile.email ? activeProfile.email.split("@")[0] : "CitySpace Member");

  return (
    <main className="cs-profile-container">
      {/* Top Breadcrumb & Quick Actions Bar */}
      <nav className="cs-profile-top-bar" aria-label="Profile navigation">
        <button
          className="cs-profile-back-link"
          type="button"
          onClick={() => navigate("/home")}
        >
          <FiArrowLeft aria-hidden="true" />
          <span>Back to Home</span>
        </button>

      </nav>

      {/* Floating Feedback Alerts */}
      {successMessage && (
        <div className="cs-profile-alert success" role="status">
          <FiCheckCircle aria-hidden="true" />
          <span>{successMessage}</span>
          <button type="button" onClick={() => setSuccessMessage("")} aria-label="Close">
            <FiX />
          </button>
        </div>
      )}

      {error && (
        <div className="cs-profile-alert error" role="alert">
          <FiAlertCircle aria-hidden="true" />
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Close">
            <FiX />
          </button>
        </div>
      )}

      {/* Master Profile Hero Card */}
      <section className="cs-profile-hero-card">
        {/* Artistic Aurora Cover Banner */}
        <div className="cs-hero-cover-banner">
          <div className="cs-cover-badge">
            <span className="cs-pulse-dot" />
            <span>Active Member</span>
          </div>
          <div className="cs-cover-location-tag">
            <FiMapPin aria-hidden="true" />
            <span>{activeCity}, India</span>
          </div>
        </div>

        {/* User Identity Details & Avatar Overlap */}
        <div className="cs-hero-identity-row">
          <div className="cs-avatar-wrapper">
            <div
              className={`cs-avatar-ring ${hasSavedPhoto ? "is-clickable" : "is-uploadable"}`}
              onClick={() => {
                if (hasSavedPhoto) {
                  setShowPhotoPreview(true);
                } else {
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={hasSavedPhoto ? "View profile photo in full size" : "Upload profile photo"}
              title={hasSavedPhoto ? "Click to view full size photo" : "Click to upload photo"}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (hasSavedPhoto) {
                    setShowPhotoPreview(true);
                  } else {
                    fileInputRef.current?.click();
                  }
                }
              }}
            >
              {profilePicture && failedProfilePicture !== profilePicture ? (
                <>
                  <img
                    src={profilePicture}
                    alt={`${displayName}'s avatar`}
                    className="cs-avatar-img"
                    onError={() => setFailedProfilePicture(profilePicture)}
                  />
                  <div className="cs-avatar-zoom-badge" aria-hidden="true">
                    <FiZoomIn />
                  </div>
                </>
              ) : (
                <div className="cs-avatar-fallback">
                  <FiUser aria-hidden="true" />
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              className="cs-hidden-file-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageSelection}
              aria-label="Select photo"
            />
          </div>

          <div className="cs-hero-info">
            <div className="cs-name-row">
              <h1 className="cs-user-display-name">{displayName}</h1>
              <span className="cs-verified-pill" title="Verified Account">
                <FiCheckCircle aria-hidden="true" />
                <span>Verified</span>
              </span>
            </div>

            <p className="cs-user-email-text">
              <FiMail aria-hidden="true" />
              <span>{activeProfile.email || "No email provided"}</span>
            </p>

            <div className="cs-user-tags-row">
              <span className="cs-role-badge">🌟 CitySpace Explorer</span>
              <span className="cs-member-since">
                <span className="cs-member-since-icon" aria-hidden="true">
                  <FiCalendar />
                </span>
                <span>Joined {joinedDate}</span>
              </span>
            </div>

            <div className="cs-photo-quick-links">
              {hasSavedPhoto && (
                <button
                  type="button"
                  className="cs-photo-quick-btn cs-photo-quick-btn-view"
                  onClick={() => setShowPhotoPreview(true)}
                  title="View full size profile photo"
                >
                  <FiMaximize2 aria-hidden="true" />
                  <span>View Full Size</span>
                </button>
              )}

              <button
                type="button"
                className="cs-photo-quick-btn"
                disabled={isUploading || isRemovingPhoto}
                onClick={() => fileInputRef.current?.click()}
                title="Upload or change your profile picture"
              >
                <FiCamera aria-hidden="true" />
                <span>{hasSavedPhoto ? "Change Photo" : "Upload Photo"}</span>
              </button>

              {hasSavedPhoto && (
                <button
                  type="button"
                  className="cs-photo-quick-btn cs-photo-quick-btn-danger"
                  disabled={isUploading || isRemovingPhoto}
                  onClick={() => setShowRemoveConfirm(true)}
                  title="Remove current profile photo"
                >
                  <FiTrash2 aria-hidden="true" />
                  <span>Remove Photo</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Profile Picture Pending Save Actions */}
        {selectedProfilePicture && (
          <div className="cs-pending-photo-banner">
            <span>New photo selected:</span>
            <div className="cs-pending-actions">
              <button
                type="button"
                className="cs-btn-primary"
                disabled={isUploading}
                onClick={handleSaveProfilePicture}
              >
                {isUploading ? "Uploading..." : "Save Photo"}
              </button>
              <button
                type="button"
                className="cs-btn-secondary"
                disabled={isUploading}
                onClick={() => {
                  setSelectedProfilePicture("");
                  setError("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Quick Stats Highlight Bar */}
        <div className="cs-stats-strip">
          <div
            className="cs-stat-item clickable"
            onClick={() => navigate("/my-bookings")}
            role="button"
            tabIndex={0}
            title="View all bookings"
          >
            <span className="cs-stat-number">Live</span>
            <span className="cs-stat-label">My Bookings</span>
          </div>

          <div className="cs-stat-divider" />

          <div
            className="cs-stat-item clickable"
            onClick={() => navigate("/favorites")}
            role="button"
            tabIndex={0}
            title="View wishlist"
          >
            <span className="cs-stat-number">{favoritesList.length}</span>
            <span className="cs-stat-label">Wishlist Items</span>
          </div>

          <div className="cs-stat-divider" />

          <div className="cs-stat-item">
            <span className="cs-stat-number">{activeCity}</span>
            <span className="cs-stat-label">Current City</span>
          </div>

          <div className="cs-stat-divider" />

          <div className="cs-stat-item">
            <span className="cs-stat-number">Active</span>
            <span className="cs-stat-label">Tier Status</span>
          </div>
        </div>
      </section>

      {/* Navigation Tab Bar */}
      <div className="cs-profile-tabs-wrapper">
        <button
          className={`cs-tab-button ${activeTab === "personal" ? "is-active" : ""}`}
          type="button"
          onClick={() => setActiveTab("personal")}
        >
          <FiUser aria-hidden="true" />
          <span>Personal Info</span>
        </button>

        <button
          className={`cs-tab-button ${activeTab === "bookings" ? "is-active" : ""}`}
          type="button"
          onClick={() => setActiveTab("bookings")}
        >
          <FiCalendar aria-hidden="true" />
          <span>Bookings & Passes</span>
        </button>

        <button
          className={`cs-tab-button ${activeTab === "favorites" ? "is-active" : ""}`}
          type="button"
          onClick={() => setActiveTab("favorites")}
        >
          <FiHeart aria-hidden="true" />
          <span>Saved Experiences</span>
        </button>

        <button
          className={`cs-tab-button ${activeTab === "notifications" ? "is-active" : ""}`}
          type="button"
          onClick={() => setActiveTab("notifications")}
        >
          <FiBell aria-hidden="true" />
          <span>Preferences</span>
        </button>

        <button
          className={`cs-tab-button ${activeTab === "security" ? "is-active" : ""}`}
          type="button"
          onClick={() => setActiveTab("security")}
        >
          <FiShield aria-hidden="true" />
          <span>Security</span>
        </button>
      </div>

      {/* TAB CONTENT PANELS */}

      {/* TAB 1: Personal Details */}
      {activeTab === "personal" && (
        <section className="cs-profile-panel" aria-labelledby="personal-info-heading">
          <div className="cs-panel-header">
            <h2 id="personal-info-heading" className="cs-panel-title">
              Personal Information
            </h2>
            <p className="cs-panel-subtitle">
              Manage your personal details and contact info used for reservations and passes.
            </p>
          </div>

          <div className="cs-info-grid">
            {/* Full Name Card */}
            <div className="cs-info-card">
              <div className="cs-info-card-header">
                <div className="cs-card-icon-wrap">
                  <FiUser aria-hidden="true" />
                </div>
                <div>
                  <h3 className="cs-info-label">Full Name</h3>
                  <span className="cs-info-hint">Displayed on event tickets and reservations</span>
                </div>
              </div>

              {isEditingName ? (
                <div className="cs-inline-editor">
                  <input
                    type="text"
                    className="cs-editor-input"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Enter your full name"
                    autoFocus
                  />
                  <div className="cs-editor-actions">
                    <button
                      type="button"
                      className="cs-btn-sm cs-btn-primary"
                      disabled={isSavingName}
                      onClick={handleSaveName}
                    >
                      {isSavingName ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      className="cs-btn-sm cs-btn-secondary"
                      disabled={isSavingName}
                      onClick={() => {
                        setNameDraft(activeProfile.name || "");
                        setIsEditingName(false);
                        setError("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="cs-info-value-row">
                  <span className="cs-info-value">
                    {activeProfile.name || "Name not provided"}
                  </span>
                  <button
                    type="button"
                    className="cs-btn-icon-text"
                    onClick={() => {
                      setNameDraft(activeProfile.name || "");
                      setIsEditingName(true);
                    }}
                  >
                    <FiEdit2 aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>
              )}
            </div>

            {/* Email Address Card */}
            <div className="cs-info-card">
              <div className="cs-info-card-header">
                <div className="cs-card-icon-wrap">
                  <FiMail aria-hidden="true" />
                </div>
                <div>
                  <h3 className="cs-info-label">Email Address</h3>
                  <span className="cs-info-hint">Used for booking receipts and security notices</span>
                </div>
              </div>

              {isEditingEmail ? (
                <div className="cs-inline-editor">
                  <input
                    type="email"
                    className="cs-editor-input"
                    value={emailDraft}
                    onChange={(e) => setEmailDraft(e.target.value)}
                    placeholder="Enter new email address"
                    disabled={emailOtpSent}
                  />
                  {!emailOtpSent ? (
                    <div className="cs-editor-actions">
                      <button
                        type="button"
                        className="cs-btn-sm cs-btn-primary"
                        disabled={isSendingEmailOtp}
                        onClick={handleRequestEmailChange}
                      >
                        {isSendingEmailOtp ? "Sending..." : "Send Code"}
                      </button>
                      <button
                        type="button"
                        className="cs-btn-sm cs-btn-secondary"
                        onClick={() => {
                          setEmailDraft(activeProfile.email || "");
                          setIsEditingEmail(false);
                          setError("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="cs-otp-verify-block">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        className="cs-editor-input cs-otp-input"
                        placeholder="6-digit code"
                        value={emailOtp}
                        onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ""))}
                      />
                      <div className="cs-editor-actions">
                        <button
                          type="button"
                          className="cs-btn-sm cs-btn-primary"
                          disabled={isVerifyingEmail}
                          onClick={handleVerifyEmailChange}
                        >
                          {isVerifyingEmail ? "Verifying..." : "Verify Code"}
                        </button>
                        <button
                          type="button"
                          className="cs-btn-sm cs-btn-secondary"
                          onClick={() => {
                            setEmailOtpSent(false);
                            setEmailOtp("");
                            setIsEditingEmail(false);
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="cs-info-value-row">
                  <span className="cs-info-value">{activeProfile.email}</span>
                  <button
                    type="button"
                    className="cs-btn-icon-text"
                    onClick={() => {
                      setEmailDraft(activeProfile.email || "");
                      setEmailOtpSent(false);
                      setIsEditingEmail(true);
                    }}
                  >
                    <FiEdit2 aria-hidden="true" />
                    <span>Change</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Phone Card */}
            <div className="cs-info-card">
              <div className="cs-info-card-header">
                <div className="cs-card-icon-wrap">
                  <FiPhone aria-hidden="true" />
                </div>
                <div>
                  <h3 className="cs-info-label">Mobile Number</h3>
                  <span className="cs-info-hint">For instant WhatsApp updates and ticket passes</span>
                </div>
              </div>

              {isEditingPhone ? (
                <div className="cs-inline-editor">
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className="cs-editor-input"
                    value={phoneDraft}
                    onChange={(e) => setPhoneDraft(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 10-digit mobile number"
                    autoFocus
                  />
                  <div className="cs-editor-actions">
                    <button
                      type="button"
                      className="cs-btn-sm cs-btn-primary"
                      disabled={isSavingPhone}
                      onClick={handleSavePhone}
                    >
                      {isSavingPhone ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      className="cs-btn-sm cs-btn-secondary"
                      disabled={isSavingPhone}
                      onClick={() => {
                        setPhoneDraft(activeProfile.phone || "");
                        setIsEditingPhone(false);
                        setError("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="cs-info-value-row">
                  <span className="cs-info-value">
                    {activeProfile.phone ? `+91 ${activeProfile.phone}` : "Not provided"}
                  </span>
                  <button
                    type="button"
                    className="cs-btn-icon-text"
                    onClick={() => {
                      setPhoneDraft(activeProfile.phone || "");
                      setIsEditingPhone(true);
                    }}
                  >
                    <FiEdit2 aria-hidden="true" />
                    <span>{activeProfile.phone ? "Edit" : "Add"}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Location & Default City Card */}
            <div className="cs-info-card">
              <div className="cs-info-card-header">
                <div className="cs-card-icon-wrap">
                  <FiMapPin aria-hidden="true" />
                </div>
                <div>
                  <h3 className="cs-info-label">Active City</h3>
                  <span className="cs-info-hint">Used for localized recommendations and events</span>
                </div>
              </div>

              <div className="cs-info-value-row">
                <span className="cs-info-value">{activeCity}, Tamil Nadu</span>
                <span className="cs-city-active-tag">Current City</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: Bookings & Activity */}
      {activeTab === "bookings" && (
        <section className="cs-profile-panel cs-bookings-panel" aria-labelledby="bookings-heading">
          <div className="cs-panel-header cs-bookings-panel-header">
            <h2 id="bookings-heading" className="cs-panel-title">
              My Bookings & Experience Passes
            </h2>
            <p className="cs-panel-subtitle">
              Review your live events, restaurant tables, sports court slots, and activities. Open a booking to find its QR pass, venue directions, and payment receipt when available.
            </p>
          </div>

          <div className="cs-bookings-quick-banner">
            <div className="cs-bookings-banner-content">
              <h3>Your booking details, all in one place</h3>
              <p>View upcoming and past bookings, then open a booking for its pass and important details.</p>
            </div>
            <button
              type="button"
              className="cs-btn-primary"
              onClick={() => navigate("/my-bookings")}
            >
              <span>View All Bookings</span>
              <FiExternalLink aria-hidden="true" />
            </button>
          </div>

          <section className="cs-booking-category-section" aria-labelledby="booking-categories-heading">
            <div className="cs-booking-section-header">
              <h3 id="booking-categories-heading" className="cs-booking-section-title">Booking categories</h3>
              <p>Choose an experience to explore and book.</p>
            </div>
            <div className="cs-category-shortcuts-grid">
              <button
                type="button"
                className="cs-shortcut-card"
                onClick={() => navigate("/events")}
              >
                <span className="cs-shortcut-icon" aria-hidden="true">🎟️</span>
                <span className="cs-shortcut-title">Live Events</span>
                <span className="cs-shortcut-description">Concerts, comedy, and theatre shows</span>
              </button>

              <button
                type="button"
                className="cs-shortcut-card"
                onClick={() => navigate("/dining")}
              >
                <span className="cs-shortcut-icon" aria-hidden="true">🍽️</span>
                <span className="cs-shortcut-title">Dining Reservations</span>
                <span className="cs-shortcut-description">Rooftop dining, chef's tables, and bistros</span>
              </button>

              <button
                type="button"
                className="cs-shortcut-card"
                onClick={() => navigate("/play")}
              >
                <span className="cs-shortcut-icon" aria-hidden="true">🏸</span>
                <span className="cs-shortcut-title">Play Venues</span>
                <span className="cs-shortcut-description">Turfs, badminton, and pickleball courts</span>
              </button>

              <button
                type="button"
                className="cs-shortcut-card"
                onClick={() => navigate("/activities")}
              >
                <span className="cs-shortcut-icon" aria-hidden="true">🎯</span>
                <span className="cs-shortcut-title">Activities & Adventures</span>
                <span className="cs-shortcut-description">Go-karting, escape rooms, workshops</span>
              </button>
            </div>
          </section>

          <section className="cs-booking-tools-section" aria-labelledby="booking-tools-heading">
            <div className="cs-booking-section-header">
              <h3 id="booking-tools-heading" className="cs-booking-section-title">Included with your booking</h3>
              <p>Find key details in the booking information.</p>
            </div>
            <div className="cs-booking-tools-grid">
              <Link
                to="/my-bookings?view=qr-passes"
                className="cs-booking-tool-card"
                aria-label="View QR passes for your bookings"
              >
                <span className="cs-booking-tool-icon" aria-hidden="true">🎫</span>
                <div>
                  <h4>QR Passes</h4>
                  <p>Open your digital pass and show its QR code at check-in.</p>
                </div>
                <span className="cs-booking-tool-action">View passes <FiExternalLink aria-hidden="true" /></span>
              </Link>
              <Link
                to="/my-bookings?view=venue-directions"
                className="cs-booking-tool-card"
                aria-label="View venue directions for your bookings"
              >
                <span className="cs-booking-tool-icon" aria-hidden="true">📍</span>
                <div>
                  <h4>Venue Directions</h4>
                  <p>Check the venue location and directions before you go.</p>
                </div>
                <span className="cs-booking-tool-action">View directions <FiExternalLink aria-hidden="true" /></span>
              </Link>
              <Link
                to="/my-bookings?view=invoice-receipts"
                className="cs-booking-tool-card"
                aria-label="View receipts for your bookings"
              >
                <span className="cs-booking-tool-icon" aria-hidden="true">🧾</span>
                <div>
                  <h4>Invoice Receipts</h4>
                  <p>Review payment summaries and receipts for supported bookings.</p>
                </div>
                <span className="cs-booking-tool-action">View receipts <FiExternalLink aria-hidden="true" /></span>
              </Link>
            </div>
          </section>
        </section>
      )}

      {/* TAB 3: Saved Experiences (Wishlist) */}
      {activeTab === "favorites" && (
        <section className="cs-profile-panel" aria-labelledby="favorites-heading">
          <div className="cs-panel-header">
            <h2 id="favorites-heading" className="cs-panel-title">
              Saved Experiences & Wishlist ({favoritesList.length})
            </h2>
            <p className="cs-panel-subtitle">
              Your handpicked experiences saved for upcoming weekends and celebrations.
            </p>
          </div>

          {favoritesList.length > 0 ? (
            <>
              <div className="cs-favorites-preview-grid">
                {favoritesList.slice(0, 6).map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="cs-fav-preview-card"
                    onClick={() => {
                      if (item.route) navigate(item.route);
                      else navigate("/favorites");
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    {item.image && (
                      <img src={item.image} alt={item.title || item.name} className="cs-fav-card-img" />
                    )}
                    <div className="cs-fav-card-body">
                      <h4>{item.title || item.name}</h4>
                      <p>{item.location || item.category || activeCity}</p>
                      {item.price && <span className="cs-fav-price">{item.price}</span>}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ textAlign: "center", marginTop: 24 }}>
                <button
                  type="button"
                  className="cs-btn-secondary"
                  onClick={() => navigate("/favorites")}
                >
                  Open Full Wishlist Page →
                </button>
              </div>
            </>
          ) : (
            <div className="cs-empty-state-box">
              <span className="cs-empty-icon">💖</span>
              <h3>No saved experiences yet</h3>
              <p>Explore city events, restaurants, and activities, and tap the heart icon to save them here.</p>
              <button
                type="button"
                className="cs-btn-primary"
                onClick={() => navigate("/home")}
              >
                Explore CitySpace
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Preferences & Notifications */}
      {activeTab === "notifications" && (
        <section className="cs-profile-panel" aria-labelledby="preferences-heading">
          <div className="cs-panel-header">
            <h2 id="preferences-heading" className="cs-panel-title">
              Notifications & Communications
            </h2>
            <p className="cs-panel-subtitle">
              Customize how and when CitySpace notifies you about passes and upcoming plans.
            </p>
          </div>

          <div className="cs-toggles-list">
            <div className="cs-toggle-row">
              <div className="cs-toggle-meta">
                <h4>WhatsApp Booking Alerts</h4>
                <p>Receive your ticket QR codes and instant booking confirmations directly on WhatsApp.</p>
              </div>
              <label className="cs-switch">
                <input
                  type="checkbox"
                  checked={notifyWhatsApp}
                  onChange={(e) => {
                    setNotifyWhatsApp(e.target.checked);
                    showSuccessToast("Notification preferences updated.");
                  }}
                />
                <span className="cs-slider" />
              </label>
            </div>

            <div className="cs-toggle-row">
              <div className="cs-toggle-meta">
                <h4>Email Invoices & Updates</h4>
                <p>Detailed PDF tax receipts, venue entry instructions, and booking confirmations.</p>
              </div>
              <label className="cs-switch">
                <input
                  type="checkbox"
                  checked={notifyEmail}
                  onChange={(e) => {
                    setNotifyEmail(e.target.checked);
                    showSuccessToast("Notification preferences updated.");
                  }}
                />
                <span className="cs-slider" />
              </label>
            </div>

            <div className="cs-toggle-row">
              <div className="cs-toggle-meta">
                <h4>Promotional Deals & Exclusive Drops</h4>
                <p>Early-bird concert access, chef table invites, and member discount codes.</p>
              </div>
              <label className="cs-switch">
                <input
                  type="checkbox"
                  checked={notifyPromos}
                  onChange={(e) => {
                    setNotifyPromos(e.target.checked);
                    showSuccessToast("Notification preferences updated.");
                  }}
                />
                <span className="cs-slider" />
              </label>
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: Security & Account */}
      {activeTab === "security" && (
        <section className="cs-profile-panel" aria-labelledby="security-heading">
          <div className="cs-panel-header">
            <h2 id="security-heading" className="cs-panel-title">
              Account Security & Login
            </h2>
            <p className="cs-panel-subtitle">
              Manage your password and review your active authentication session.
            </p>
          </div>

          <div className="cs-security-cards">
            <div className="cs-security-card">
              <div className="cs-sec-meta">
                <div className="cs-card-icon-wrap">
                  <FiLock />
                </div>
                <div>
                  <h4>Account Password</h4>
                  <p>Keep your account secure with regular password updates.</p>
                </div>
              </div>
              <button
                type="button"
                className="cs-btn-secondary"
                onClick={() => navigate("/forgot-password")}
              >
                Change Password
              </button>
            </div>

            <div className="cs-security-card">
              <div className="cs-sec-meta">
                <div className="cs-card-icon-wrap">
                  <FiShield />
                </div>
                <div>
                  <h4>Active Session</h4>
                  <p>Logged in on Web Browser ({activeCity}, India)</p>
                </div>
              </div>
              <span className="cs-status-active-pill">Current Device</span>
            </div>

          </div>
        </section>
      )}

      {/* Full-Size Profile Photo Lightbox Modal */}
      {showPhotoPreview && profilePicture && (
        <div
          className="cs-lightbox-backdrop"
          onClick={() => setShowPhotoPreview(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="photo-lightbox-title"
        >
          <div
            className="cs-lightbox-container"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cs-lightbox-header">
              <div className="cs-lightbox-user-meta">
                <span id="photo-lightbox-title" className="cs-lightbox-title">
                  {displayName}
                </span>
                <span className="cs-lightbox-subtitle">Profile Photo</span>
              </div>
              <button
                type="button"
                className="cs-lightbox-close-btn"
                onClick={() => setShowPhotoPreview(false)}
                aria-label="Close photo preview"
                title="Close (Esc)"
              >
                <FiX />
              </button>
            </div>

            <div className="cs-lightbox-image-wrap">
              <img
                src={profilePicture}
                alt={`${displayName}'s profile photo`}
                className="cs-lightbox-image"
              />
            </div>
          </div>
        </div>
      )}

      {/* Remove Photo Confirmation Modal */}
      {showRemoveConfirm && (
        <div
          className="cs-modal-backdrop"
          onClick={() => {
            if (!isRemovingPhoto) setShowRemoveConfirm(false);
          }}
        >
          <div
            className="cs-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-photo-modal-title"
          >
            <div className="cs-modal-danger-icon">
              <FiTrash2 aria-hidden="true" />
            </div>
            <h3 id="remove-photo-modal-title" className="cs-modal-title">
              Remove Profile Photo?
            </h3>
            <p className="cs-modal-desc">
              Are you sure you want to remove your current profile photo? Your profile will revert to the default avatar icon.
            </p>
            <div className="cs-modal-actions">
              <button
                type="button"
                className="cs-btn-danger"
                disabled={isRemovingPhoto}
                onClick={handleRemoveProfilePicture}
              >
                {isRemovingPhoto ? "Removing..." : "Yes, Remove Photo"}
              </button>
              <button
                type="button"
                className="cs-btn-secondary"
                disabled={isRemovingPhoto}
                onClick={() => setShowRemoveConfirm(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default UserProfile;
