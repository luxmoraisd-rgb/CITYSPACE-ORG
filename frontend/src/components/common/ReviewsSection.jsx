import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  fetchReviews,
  submitReview,
  updateReview,
  deleteReview,
  computeRatingSummary,
  getStoredUser,
  getStoredUserId,
  getStoredUserName,
  hasExplicitStoredUserId,
  syncStoredUserProfile,
} from '../../api/reviewApi';
import './ReviewsSection.css';

const DEFAULT_RATING_LABELS = {
  1: 'Terrible Experience',
  2: 'Needs Improvement',
  3: 'Average / Fair',
  4: 'Very Good Experience',
  5: 'Exceptional & Highly Recommended',
};

const PLAY_RATING_LABELS = {
  1: 'Poor Arena Condition',
  2: 'Needs Ground Maintenance',
  3: 'Decent Ground / Fair Play',
  4: 'Great Playing Experience',
  5: 'World-Class Sports Arena',
};

const PLAY_QUICK_TAGS = [
  '✨ Pristine Turf / Court',
  '💡 High-Lux Floodlights',
  '🚗 Easy Parking Available',
  '🏸 Quality Equipment',
  '🚿 Clean Changing & Showers',
  '🤝 Helpful Ground Staff',
];

const REVIEW_EMOJIS = [
  '😊', '😍', '👍', '😞', '😂', '🎉', '❤️', '🙏',
  '🤩', '🥰', '😄', '😎', '🤗', '😋', '✨', '🔥',
  '👏', '🙌', '💯', '😐', '😕', '😢', '😭', '👎',
  '🤔', '🌟', '💖', '🥳',
];
const INITIAL_REVIEW_EMOJI_COUNT = 8;

const formatReviewDate = (rawDate) => {
  if (!rawDate) return 'Recently';
  try {
    const d = new Date(rawDate);
    if (isNaN(d.getTime())) return 'Recently';
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Recently';
  }
};

const renderStarIcons = (rating, size = 18) => {
  const rounded = Math.round(rating);
  return (
    <div className="cs-stars-row" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`cs-star-svg ${star <= rounded ? 'filled' : 'empty'}`}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={star <= rounded ? '#f59e0b' : 'none'}
          stroke={star <= rounded ? '#f59e0b' : '#cbd5e1'}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
};

export default function ReviewsSection({
  targetId,
  targetName = 'Arena',
  categoryName = 'Play',
  initialReviews = [],
  onRatingUpdate,
  hideInviteStrip = false,
  hideFilterPills = false,
  hideBadge = false,
  allowDelete = false,
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [signedInUser, setSignedInUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(false);
  const [selectedRatingFilter, setSelectedRatingFilter] = useState('all');
  const [helpfulVotes, setHelpfulVotes] = useState({});

  // Review modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [showAllReviewEmojis, setShowAllReviewEmojis] = useState(false);
  const reviewTextareaRef = useRef(null);
  const [selectedTags, setSelectedTags] = useState([]);
  const [reviewError, setReviewError] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const isPlay = categoryName?.toLowerCase() === 'play';
  const isOwnerManagedCategory = ['play', 'activities', 'store'].includes(categoryName?.toLowerCase());
  const ratingLabels = isPlay ? PLAY_RATING_LABELS : DEFAULT_RATING_LABELS;
  const visibleReviewEmojis = showAllReviewEmojis
    ? REVIEW_EMOJIS
    : REVIEW_EMOJIS.slice(0, INITIAL_REVIEW_EMOJI_COUNT);

  useEffect(() => {
    const textarea = reviewTextareaRef.current;
    if (!reviewModalOpen || !textarea) return;

    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [reviewModalOpen, reviewText]);

  // Prevent background page from jumping/scrolling when modal is open
  useEffect(() => {
    if (reviewModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [reviewModalOpen]);

  // Keep signed-in user synced and hydrate missing profile name from /auth/profile
  useEffect(() => {
    let active = true;

    const syncAuth = () => {
      if (active) setSignedInUser(getStoredUser());
    };

    syncStoredUserProfile().then((hydratedUser) => {
      if (active && hydratedUser) {
        setSignedInUser(hydratedUser);
      }
    });

    window.addEventListener('auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      active = false;
      window.removeEventListener('auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  // Fetch reviews on mount or when targetId changes
  useEffect(() => {
    if (!targetId) return;
    let active = true;

    const loadReviews = async () => {
      setLoading(true);
      try {
        const data = await fetchReviews(targetId);
        if (active) {
          setReviews(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) setReviews([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadReviews();
    return () => {
      active = false;
    };
  }, [targetId]);

  // Compute rating summary from reviews
  const summary = useMemo(() => computeRatingSummary(reviews), [reviews]);
  const { averageRating, totalReviews, ratingBars } = summary;

  // Stable ref for parent callback to prevent re-render feedback loops
  const onRatingUpdateRef = useRef(onRatingUpdate);
  useEffect(() => {
    onRatingUpdateRef.current = onRatingUpdate;
  }, [onRatingUpdate]);

  const lastNotifiedRef = useRef({ avg: null, total: null });

  // Notify parent component only when rating or review count actually changes
  useEffect(() => {
    if (
      lastNotifiedRef.current.avg === averageRating &&
      lastNotifiedRef.current.total === totalReviews
    ) {
      return;
    }
    lastNotifiedRef.current = { avg: averageRating, total: totalReviews };
    if (typeof onRatingUpdateRef.current === 'function') {
      onRatingUpdateRef.current(averageRating, totalReviews);
    }
  }, [averageRating, totalReviews]);

  // Filtered reviews
  const filteredReviews = useMemo(() => {
    if (selectedRatingFilter === 'all') return reviews;
    if (selectedRatingFilter === 'turf') {
      return reviews.filter((r) =>
        (r.review || r.reviewComment || '').toLowerCase().includes('turf') ||
        (r.review || r.reviewComment || '').toLowerCase().includes('court')
      );
    }
    if (selectedRatingFilter === 'floodlight') {
      return reviews.filter((r) =>
        (r.review || r.reviewComment || '').toLowerCase().includes('light') ||
        (r.review || r.reviewComment || '').toLowerCase().includes('night')
      );
    }
    const target = Number(selectedRatingFilter);
    return reviews.filter((r) => Math.round(Number(r.rating || 0)) === target);
  }, [reviews, selectedRatingFilter]);

  const toggleHelpful = (key) => {
    setHelpfulVotes((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleTagToggle = (tag) => {
    setSelectedTags((prev) => {
      const exists = prev.includes(tag);
      const nextTags = exists ? prev.filter((t) => t !== tag) : [...prev, tag];

      // Update text accordingly
      setReviewText((currentText) => {
        if (!exists) {
          return currentText ? `${currentText} • ${tag}` : tag;
        } else {
          return currentText.replace(` • ${tag}`, '').replace(tag, '').trim();
        }
      });

      return nextTags;
    });
  };

  const handleEmojiInsert = (emoji) => {
    const textarea = reviewTextareaRef.current;
    const start = textarea?.selectionStart ?? reviewText.length;
    const end = textarea?.selectionEnd ?? reviewText.length;
    const nextText = `${reviewText.slice(0, start)}${emoji}${reviewText.slice(end)}`;

    setReviewText(nextText);
    requestAnimationFrame(() => {
      if (!textarea) return;
      textarea.focus();
      const cursor = start + emoji.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');

    let user = getStoredUser();
    if (user && getStoredUserName(user) === 'Customer') {
      user = await syncStoredUserProfile();
    }
    const userId = getStoredUserId(user) || '3';
    const storedName = getStoredUserName(user);
    const userName = storedName !== 'Customer' ? storedName : (isPlay ? 'Player' : 'Customer');

    if (!targetId) {
      setReviewError('Arena ID is missing. Please refresh the page and try again.');
      return;
    }

    if (reviewRating < 1 || reviewRating > 5) {
      setReviewError('Please select a star rating.');
      return;
    }

    if (!reviewText.trim()) {
      setReviewError('Please share your thoughts and review comments.');
      return;
    }

    setReviewSubmitting(true);

    try {
      if (isOwnerManagedCategory ? editingReviewId != null : editingReviewId) {
        const updated = await updateReview(editingReviewId, {
          rating: reviewRating,
          reviewComment: reviewText.trim(),
        });
        setReviews((prev) =>
          prev.map((item) =>
            (isOwnerManagedCategory
              ? String(item.reviewId ?? item.id) === String(editingReviewId)
              : item.reviewId === editingReviewId)
              ? {
                  ...item,
                  rating: updated?.rating ?? reviewRating,
                  review: isOwnerManagedCategory
                    ? updated?.reviewComment ?? updated?.review ?? reviewText.trim()
                    : updated?.review ?? reviewText.trim(),
                  reviewComment: isOwnerManagedCategory
                    ? updated?.reviewComment ?? updated?.review ?? reviewText.trim()
                    : updated?.review ?? reviewText.trim(),
                }
              : item
          )
        );
        setEditingReviewId(null);
        setReviewText('');
        setSelectedTags([]);
        setReviewRating(0);
        setHoverRating(0);
        setReviewModalOpen(false);
        return;
      }

      const response = await submitReview({
        id: targetId,
        userId,
        userName,
        categoryName,
        rating: reviewRating,
        reviewComment: reviewText.trim(),
      });

      const newReview = {
        reviewId: isOwnerManagedCategory ? response?.reviewId ?? response?.id : response?.reviewId,
        userId: response?.userId || userId,
        userName: response?.userName || userName,
        rating: reviewRating,
        review: reviewText.trim(),
        createdAt: new Date().toISOString(),
      };

      setReviews((prev) => [newReview, ...prev]);
      setEditingReviewId(null);
      setReviewText('');
      setSelectedTags([]);
      setReviewRating(0);
      setHoverRating(0);
      setReviewModalOpen(false);
    } catch (err) {
      setReviewError(
        err?.response?.data?.message ||
          (isOwnerManagedCategory && editingReviewId != null
            ? 'Unable to update review right now. Please try again.'
            : 'Unable to submit review right now. Please try again.')
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  const activeRatingDisplay = hoverRating > 0 ? hoverRating : reviewRating;

  return (
    <section className="cs-reviews-section play-mode-reviews" id="customer-reviews-section">
      {/* ── 1. Top Section Header with Prominent CTA Button ── */}
      <div className="cs-reviews-header-block">
        <div className="cs-header-left">
          {!hideBadge && (
            <div className="cs-reviews-badge">
              <span className="cs-badge-dot" />
              <span>{isPlay ? '🏅 VERIFIED ARENA & PLAYER RATINGS' : 'VERIFIED COMMUNITY REVIEWS'}</span>
            </div>
          )}
          <h2 className="cs-reviews-main-title">
            {isPlay ? 'Arena Ratings & Player Reviews' : 'Customer Ratings & Reviews'}
          </h2>
          <p className="cs-reviews-main-subtitle">
            {isPlay
              ? `Authentic ratings and court feedback from athletes who played at ${targetName}.`
              : `Real feedback from verified visitors who experienced ${targetName}.`}
          </p>
        </div>

        <button
          type="button"
          className="cs-header-cta-btn"
          onClick={() => {
            setEditingReviewId(null);
            setReviewRating(0);
            setHoverRating(0);
            setReviewText('');
            setReviewError('');
            setSelectedTags([]);
            setReviewModalOpen(true);
          }}
        >
          <span>{isPlay ? '✍️ Rate this Arena' : '✍️ Write a Review'}</span>
        </button>
      </div>

      {/* ── 2. Unified Hero Scorecard Banner ── */}
      <div className="cs-arena-scorecard-banner">
        {/* Compartment 1: Overall Rating */}
        <div className="cs-score-compartment">
          <span className="cs-compartment-eyebrow">
            {isPlay ? 'Overall Arena Score' : 'Overall Rating'}
          </span>
          <div className="cs-score-huge-wrap">
            <span className="cs-score-huge">
              {totalReviews > 0 ? averageRating.toFixed(1) : '0.0'}
            </span>
            <span className="cs-score-out-of">/ 5.0</span>
          </div>

          <div className="cs-stars-and-trust">
            {renderStarIcons(totalReviews > 0 ? averageRating : 0, 20)}
            <span className="cs-rating-trust-label">
              {totalReviews > 0
                ? `Based on ${totalReviews} verified ${isPlay ? 'player ratings' : 'reviews'}`
                : isPlay ? 'Be the first athlete to rate this arena' : 'Be the first to rate'}
            </span>
          </div>
        </div>

        {/* Compartment 2: Star Breakdown */}
        <div className="cs-breakdown-compartment">
          <span className="cs-compartment-eyebrow">Rating Distribution</span>
          <div className="cs-rating-breakdown-list">
            {ratingBars.map((row) => {
              const starCount = row.stars || row.star || 1;
              return (
                <div
                  key={row.label || starCount}
                  className={`cs-rating-bar-row ${selectedRatingFilter === String(starCount) ? 'active-filter' : ''}`}
                  onClick={() =>
                    setSelectedRatingFilter(
                      selectedRatingFilter === String(starCount) ? 'all' : String(starCount)
                    )
                  }
                  title={`Filter by ${starCount} ★`}
                  role="button"
                  tabIndex={0}
                >
                  <div className="cs-rating-bar-label">
                    <span className="cs-rating-bar-num">{starCount}</span>
                    <div className="cs-rating-bar-stars" aria-label={`${starCount} stars`}>
                      {Array.from({ length: starCount }).map((_, i) => (
                        <svg key={i} width="11" height="11" viewBox="0 0 24 24" fill="#f59e0b" stroke="none">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      ))}
                    </div>
                  </div>
                  <div className="cs-rating-track">
                    <div
                      className="cs-rating-fill"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="cs-rating-percent">{row.pct}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compartment 3: Sports Arena Facility Highlights */}
        {isPlay && (
          <div className="cs-highlights-compartment">
            <span className="cs-compartment-eyebrow">Arena Facility Highlights</span>
            <div className="cs-facility-badges-grid">
              <div className="cs-facility-badge">
                <span className="facility-icon">🏟️</span>
                <div className="facility-info">
                  <span className="facility-name">Court Quality</span>
                  <span className="facility-rating">{totalReviews > 0 ? averageRating.toFixed(1) : '4.9'} ★</span>
                </div>
              </div>
              <div className="cs-facility-badge">
                <span className="facility-icon">💡</span>
                <div className="facility-info">
                  <span className="facility-name">Floodlights</span>
                  <span className="facility-rating">4.8 ★</span>
                </div>
              </div>
              <div className="cs-facility-badge">
                <span className="facility-icon">🚗</span>
                <div className="facility-info">
                  <span className="facility-name">Ground Parking</span>
                  <span className="facility-status">Available</span>
                </div>
              </div>
              <div className="cs-facility-badge">
                <span className="facility-icon">🚿</span>
                <div className="facility-info">
                  <span className="facility-name">Amenities</span>
                  <span className="facility-rating">4.7 ★</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── 3. Slim Player Invite Strip ── */}
      {!hideInviteStrip && (
        <div className="cs-player-invite-strip">
          <div className="cs-invite-strip-left">
            <span className="cs-invite-emoji">{isPlay ? '🏸' : '🌟'}</span>
            <div className="cs-invite-text">
              <strong>{isPlay ? `Played at ${targetName}?` : `Experienced ${targetName}?`}</strong>
              <p>
                {isPlay
                  ? 'Help fellow players book with confidence by sharing your thoughts on court bounce, lighting, and staff.'
                  : 'Help the community discover genuine experiences by sharing your authentic feedback.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="cs-invite-strip-btn"
            onClick={() => {
              setReviewRating(0);
              setHoverRating(0);
              setReviewError('');
              setSelectedTags([]);
              setReviewModalOpen(true);
            }}
          >
            <span>{isPlay ? 'Write Player Review' : 'Write a Review'}</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </div>
      )}

      {/* ── 4. Filter Bar & Customer Reviews Stream ── */}
      <div className="cs-reviews-stream-section">
        <div className="cs-stream-header-row">
          <h3 className="cs-stream-title">
            {isPlay ? 'Recent Player Reviews' : 'Recent Customer Reviews'}
            <span className="cs-stream-count">({reviews.length})</span>
          </h3>

          {/* Filter Pills */}
          {!hideFilterPills && (
            <div className="cs-filter-pills-row">
              <button
                type="button"
                className={`cs-filter-pill ${selectedRatingFilter === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedRatingFilter('all')}
              >
                All ({reviews.length})
              </button>
              {[5, 4, 3, 2, 1].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`cs-filter-pill ${selectedRatingFilter === String(s) ? 'active' : ''}`}
                  onClick={() => setSelectedRatingFilter(selectedRatingFilter === String(s) ? 'all' : String(s))}
                >
                  ★ {s} Stars
                </button>
              ))}
              {isPlay && (
                <>
                  <button
                    type="button"
                    className={`cs-filter-pill ${selectedRatingFilter === 'turf' ? 'active' : ''}`}
                    onClick={() => setSelectedRatingFilter(selectedRatingFilter === 'turf' ? 'all' : 'turf')}
                  >
                    🏟️ Turf / Court
                  </button>
                  <button
                    type="button"
                    className={`cs-filter-pill ${selectedRatingFilter === 'floodlight' ? 'active' : ''}`}
                    onClick={() => setSelectedRatingFilter(selectedRatingFilter === 'floodlight' ? 'all' : 'floodlight')}
                  >
                    💡 Lighting
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && reviews.length === 0 ? (
          <div className="cs-reviews-loading">
            <span className="cs-loading-spinner" />
            <p>{isPlay ? 'Loading player reviews from database...' : 'Loading reviews...'}</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          /* Empty State */
          <div className="cs-reviews-empty-card">
            <div className="cs-empty-illustration">{isPlay ? '🏆 🏸 ⚽' : '💬 ✨'}</div>
            <h4 className="cs-empty-title">
              {selectedRatingFilter !== 'all'
                ? `No ${selectedRatingFilter} reviews match this filter`
                : isPlay
                ? 'No player reviews yet for this arena'
                : 'No reviews yet — be the first!'}
            </h4>
            <p className="cs-empty-desc">
              {selectedRatingFilter !== 'all'
                ? 'Try viewing all ratings or clear the filter to read other feedback.'
                : isPlay
                ? `Played a game here? Be the very first athlete to rate the court, lighting, and amenities to help Chennai's sports community!`
                : `Have you visited ${targetName}? Share your experience and be the trendsetter for the CitySpace community!`}
            </p>
            {selectedRatingFilter !== 'all' ? (
              <button
                type="button"
                className="cs-empty-action-btn"
                onClick={() => setSelectedRatingFilter('all')}
              >
                View All Reviews
              </button>
            ) : !hideInviteStrip ? (
              <button
                type="button"
                className="cs-empty-action-btn"
                onClick={() => {
                  setReviewRating(0);
                  setHoverRating(0);
                  setReviewError('');
                  setSelectedTags([]);
                  setReviewModalOpen(true);
                }}
              >
                {isPlay ? '✍️ Rate this Arena First' : '✍️ Write the First Review'}
              </button>
            ) : null}
          </div>
        ) : (
          /* List of Modern Review Cards */
          <div className="cs-reviews-grid">
            {(() => {
              const signedInUserId = getStoredUserId(signedInUser);
              const signedInName = getStoredUserName(signedInUser);
              const hasSignedInId = hasExplicitStoredUserId(signedInUser);

              return filteredReviews.map((rev, idx) => {
                const rScore = Number(rev.rating || 0);
                const reviewUserId = String(
                  rev.userId ||
                  rev.user?.userId ||
                  rev.user?.id ||
                  rev.authId ||
                  ''
                );
                const reviewOwnerId = String(
                  rev.userId ??
                  rev.user?.userId ??
                  rev.user?.id ??
                  rev.authId ??
                  ''
                );
                const reviewId = isOwnerManagedCategory ? rev.reviewId ?? rev.id : rev.reviewId;
                const storedReviewName = String(rev.userName || rev.name || rev.user?.name || '').trim();
                const isSignedInUsersReview =
                  signedInName !== 'Customer' &&
                  (
                    (hasSignedInId && reviewUserId && reviewUserId === signedInUserId) ||
                    String(rev.reviewId || '').startsWith('local-')
                  );
                const isCurrentUsersReview =
                  isOwnerManagedCategory &&
                  hasSignedInId &&
                  reviewOwnerId !== '' &&
                  reviewOwnerId === signedInUserId;
                const showReviewActions = isOwnerManagedCategory
                  ? isCurrentUsersReview && reviewId != null && String(reviewId).trim() !== ''
                  : allowDelete;
                const author =
                  isSignedInUsersReview
                    ? signedInName
                    : storedReviewName && !/^(customer|player)$/i.test(storedReviewName)
                      ? storedReviewName
                      : (isPlay ? 'Verified Player' : 'Verified Customer');
                const initial = author.charAt(0).toUpperCase();
                const revKey = `${author}-${idx}-${rev.createdAt || ''}`;
                const isHelpful = Boolean(helpfulVotes[revKey]);

                return (
                <article key={revKey} className="cs-review-card">
                  <div className="cs-card-header">
                    <div className="cs-user-meta">
                      <div className="cs-user-avatar">{initial}</div>
                      <div className="cs-user-text">
                        <div className="cs-name-row">
                          <span className="cs-user-name">{author}</span>
                          <span className="cs-verified-chip" title="Verified Booking">
                            {isPlay ? '✓ Verified Player' : '✓ Verified'}
                          </span>
                        </div>
                        <span className="cs-review-date-text">
                          {formatReviewDate(rev.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="cs-card-rating-badge">
                      <span className="cs-card-stars">{renderStarIcons(rScore, 14)}</span>
                      <span className="cs-score-pill">★ {rScore.toFixed(1)}</span>
                    </div>
                  </div>

                  <p className="cs-card-comment">
                    {rev.review || rev.reviewComment || 'Great arena! Clean turf and excellent floodlight visibility.'}
                  </p>

                  <div className="cs-card-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <button
                      type="button"
                      className={`cs-helpful-btn ${isHelpful ? 'voted' : ''}`}
                      onClick={() => toggleHelpful(revKey)}
                    >
                      <span className="helpful-icon">👍</span>
                      <span>{isHelpful ? 'Helpful (1)' : 'Helpful'}</span>
                    </button>

                    {showReviewActions && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              isOwnerManagedCategory
                                ? reviewId == null || String(reviewId).trim() === ''
                                : !rev.reviewId
                            ) {
                              window.alert('Please restart the backend server to edit existing reviews.');
                              return;
                            }
                            setEditingReviewId(reviewId);
                            setReviewRating(Number(rev.rating || 5));
                            setReviewText(rev.review || rev.reviewComment || '');
                            setReviewError('');
                            setSelectedTags([]);
                            setReviewModalOpen(true);
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 999,
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#0f172a',
                            fontSize: 12.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (
                              isOwnerManagedCategory
                                ? reviewId == null || String(reviewId).trim() === ''
                                : !rev.reviewId
                            ) {
                              window.alert('Please restart the backend server to delete existing reviews.');
                              return;
                            }
                            try {
                              await deleteReview(reviewId);
                              setReviews((prev) =>
                                prev.filter((item) =>
                                  isOwnerManagedCategory
                                    ? String(item.reviewId ?? item.id) !== String(reviewId)
                                    : item.reviewId !== reviewId
                                )
                              );
                            } catch (err) {
                              if (isOwnerManagedCategory) {
                                window.alert(
                                  err?.response?.data?.message ||
                                    'Unable to delete this review right now. Please try again.'
                                );
                              }
                            }
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 999,
                            border: '1px solid #fecaca',
                            background: '#fff5f5',
                            color: '#dc2626',
                            fontSize: 12.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </article>
                );
              });
            })()}
          </div>
        )}
      </div>

      {/* ── 5. Luxury Review Modal with One-Tap Quick Tags (Portaled to document.body) ── */}
      {reviewModalOpen &&
        createPortal(
          <div
            className="cs-review-modal-backdrop"
            onClick={() => setReviewModalOpen(false)}
          >
            <div
              className="cs-review-modal"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <button
                type="button"
                className="cs-review-modal-close"
                onClick={() => setReviewModalOpen(false)}
                aria-label="Close review modal"
              >
                &times;
              </button>

              <div className="cs-modal-header">
                <span className="cs-modal-badge">{isPlay ? 'ARENA FEEDBACK' : 'LEAVE FEEDBACK'}</span>
                <h2 className="cs-modal-title">
                  {editingReviewId ? 'Edit Review' : isPlay ? 'Rate this Sports Arena' : 'Rate & Review'}
                </h2>
                <p className="cs-modal-subtitle">{targetName}</p>
              </div>

              <form onSubmit={handleSubmitReview} className="cs-modal-form">
                {/* Star Rating Picker */}
                <div className="cs-picker-box">
                  <label className="cs-picker-label">Tap stars to rate playing experience:</label>
                  <div className="cs-interactive-stars-wrap">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`cs-star-btn ${star <= activeRatingDisplay ? 'lit' : ''}`}
                        onClick={() => setReviewRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        aria-label={`${star} star`}
                      >
                        <svg
                          width="32"
                          height="32"
                          viewBox="0 0 24 24"
                          fill={star <= activeRatingDisplay ? '#f59e0b' : 'none'}
                          stroke={star <= activeRatingDisplay ? '#f59e0b' : '#cbd5e1'}
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      </button>
                    ))}
                  </div>
                  <span className="cs-rating-descriptor">
                    {activeRatingDisplay > 0
                      ? `${ratingLabels[activeRatingDisplay]} (${activeRatingDisplay} / 5)`
                      : 'Select a rating'}
                  </span>
                </div>

                {/* One-Tap Quick Tags (Play specific) */}
                {isPlay && (
                  <div className="cs-quick-tags-section">
                    <label className="cs-quick-tags-label">Quick Highlights (Tap to include):</label>
                    <div className="cs-quick-tags-wrap">
                      {PLAY_QUICK_TAGS.map((tag) => {
                        const isSelected = selectedTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            className={`cs-quick-tag-chip ${isSelected ? 'active' : ''}`}
                            onClick={() => handleTagToggle(tag)}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Comments Textarea */}
                <div className="cs-textarea-wrap">
                  <label className="cs-textarea-label" htmlFor="cs-review-text">
                    {isPlay ? 'Your Arena Comments & Player Tips' : 'Your Detailed Review'}
                  </label>
                  <div className="cs-review-emoji-picker" role="group" aria-label="Add an emoji to your review">
                    <span className="cs-review-emoji-label">Add an emoji</span>
                    <div className="cs-review-emoji-options">
                      {visibleReviewEmojis.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          className="cs-review-emoji-button"
                          aria-label={`Insert ${emoji} emoji`}
                          title={`Insert ${emoji}`}
                          onClick={() => handleEmojiInsert(emoji)}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="cs-review-emoji-toggle"
                      aria-expanded={showAllReviewEmojis}
                      onClick={() => setShowAllReviewEmojis((expanded) => !expanded)}
                    >
                      {showAllReviewEmojis ? 'See less' : 'See more'}
                    </button>
                  </div>
                  <textarea
                    id="cs-review-text"
                    ref={reviewTextareaRef}
                    rows={4}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder={
                      isPlay
                        ? 'How was your match? Share feedback on turf bounce, floodlight glare, locker rooms, or parking.'
                        : 'How was your experience? Write your authentic review here.'
                    }
                    required
                  />
                </div>

                {reviewError && <p className="cs-review-error">{reviewError}</p>}

                <button
                  type="submit"
                  className="cs-modal-submit-btn"
                  disabled={reviewSubmitting || !reviewText.trim()}
                >
                  {isOwnerManagedCategory && editingReviewId != null
                    ? reviewSubmitting ? 'Saving Review...' : 'Save Changes →'
                    : reviewSubmitting ? 'Posting Review...' : isPlay ? 'Submit Player Review →' : 'Submit Review →'}
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
