import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  MapPin,
  ShoppingBag,
  Star,
  Tag,
  X,
} from 'lucide-react';
import {
  fetchStoreDetails,
  fetchStoreHours,
  fetchStoreProducts,
  fetchStoreReviews,
  getStoredUser,
  getStoredUserId,
  submitStoreReview,
} from '../../api/storeApi';
import { computeRatingSummary } from '../../api/reviewApi';
import ReviewsSection from '../common/ReviewsSection';
import Footer from '../home/Footer';
import storeBannerImg from '../../Assets/stores banner.jpg';
import './StoreDetail.css';

const STORE_FALLBACK_GALLERY = [storeBannerImg];

const StoreDetail = () => {
  const { id } = useParams();
  const cleanId = String(id || '').replace(/^store:/i, '');
  const storeId = decodeURIComponent(cleanId || '');
  const location = useLocation();
  const navigate = useNavigate();

  const routeStore = location.state?.store || location.state?.event || location.state?.experience || null;
  const initialStore = routeStore
    ? {
        ...routeStore,
        id: routeStore.id || routeStore.storeId || storeId,
        storeId: routeStore.storeId || routeStore.id || storeId,
        storeName: routeStore.storeName || routeStore.name || routeStore.title || 'Store',
        name: routeStore.storeName || routeStore.name || routeStore.title || 'Store',
        storeLocation: routeStore.storeLocation || routeStore.location || 'Chennai',
        location: routeStore.storeLocation || routeStore.location || 'Chennai',
        storeLogo: routeStore.storeLogo || routeStore.image || '',
        image: routeStore.storeLogo || routeStore.image || '',
        storeCategory: routeStore.storeCategory || routeStore.category || 'Stores',
        category: routeStore.storeCategory || routeStore.category || 'Stores',
        rating: Number(routeStore.rating || 0),
        description: routeStore.description || '',
      }
    : null;
  const storedUser = getStoredUser();
  const userId = getStoredUserId(storedUser);

  const [storeDetail, setStoreDetail] = useState(initialStore);
  const [products, setProducts] = useState([]);
  const [storeHours, setStoreHours] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [loading, setLoading] = useState(!initialStore && Boolean(storeId));
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('products');

  const [showAllPhotosModal, setShowAllPhotosModal] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const loadAllStoreData = useCallback(async () => {
    if (!storeId) {
      setError('Invalid store ID.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [detailRes, productsRes, reviewsRes, hoursRes] = await Promise.allSettled([
        fetchStoreDetails(storeId),
        fetchStoreProducts(storeId),
        fetchStoreReviews(storeId),
        fetchStoreHours(storeId),
      ]);
      setStoreHours(hoursRes.status === 'fulfilled' && Array.isArray(hoursRes.value) ? hoursRes.value : []);

      if (detailRes.status === 'fulfilled' && detailRes.value) {
        setStoreDetail(detailRes.value);
        setError('');
      } else if (initialStore) {
        setStoreDetail(initialStore);
        setError('');
      } else {
        setStoreDetail(null);
        setError('Store not found in database.');
      }

      if (productsRes.status === 'fulfilled') {
        const list = Array.isArray(productsRes.value) ? productsRes.value : [];
        setProducts(list);
        if (list.length === 0) {
          setActiveTab((prev) => (prev === 'products' ? 'catalogue' : prev));
        }
      } else {
        setProducts([]);
      }

      if (reviewsRes.status === 'fulfilled') {
        setReviews(Array.isArray(reviewsRes.value) ? reviewsRes.value : []);
      } else {
        setReviews([]);
      }
    } catch {
      setError('Failed to connect to the store backend.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAllStoreData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAllStoreData]);

  const isValidImageUrl = (url) => {
    if (!url || typeof url !== 'string') return false;
    const clean = url.trim();
    return clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('/') || clean.startsWith('data:image');
  };

  const galleryImages = useMemo(() => {
    const urls = [];
    if (Array.isArray(storeDetail?.eventImages)) {
      storeDetail.eventImages.forEach((imgUrl) => {
        if (isValidImageUrl(imgUrl)) urls.push(imgUrl);
      });
    }
    return Array.from(new Set(urls.filter(Boolean)));
  }, [storeDetail]);

  const computedSummary = useMemo(() => computeRatingSummary(reviews), [reviews]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');

    if (!userId) {
      setReviewError('Please sign in to submit a review.');
      return;
    }
    if (!reviewText.trim()) {
      setReviewError('Please enter your review comments.');
      return;
    }

    setReviewSubmitting(true);
    try {
      await submitStoreReview({
        storeId,
        id: storeId,
        userId,
        userName: storedUser?.name || storedUser?.email?.split('@')[0] || 'Customer',
        categoryName: 'Stores',
        rating: reviewRating,
        reviewComment: reviewText.trim(),
      });
      setReviewText('');
      setReviewRating(5);
      setReviewModalOpen(false);
      await loadAllStoreData();
    } catch (err) {
      setReviewError(err?.response?.data?.message || 'Unable to submit review right now.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="store-detail-page">
        <div className="store-detail-status">Loading store details from database...</div>
      </div>
    );
  }

  if (error || !storeDetail) {
    return (
      <div className="store-detail-page">
        <div className="store-detail-status">
          <p>{error || 'Store not found.'}</p>
          <button type="button" className="store-write-review-btn" onClick={() => navigate('/stores')}>
            Back to Stores
          </button>
        </div>
      </div>
    );
  }

  const ratingSummary = storeDetail.ratingSummary?.totalReviews ? storeDetail.ratingSummary : computedSummary;
  const totalReviews = Number(ratingSummary.totalReviews || 0);
  const averageRating = Number(ratingSummary.averageRating || 0);

  const ratingBars = [
    { label: '5 ★', star: 5, stars: 5, count: Number(ratingSummary.fiveStarCount || 0) },
    { label: '4 ★', star: 4, stars: 4, count: Number(ratingSummary.fourStarCount || 0) },
    { label: '3 ★', star: 3, stars: 3, count: Number(ratingSummary.threeStarCount || 0) },
    { label: '2 ★', star: 2, stars: 2, count: Number(ratingSummary.twoStarCount || 0) },
    { label: '1 ★', star: 1, stars: 1, count: Number(ratingSummary.oneStarCount || 0) },
  ];

  const heroImage = galleryImages[0] || '';
  const thumbImages = galleryImages.slice(1, 5);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)' }}>
      <div className="store-detail-page" style={{ flex: '1 0 auto', width: '100%', boxSizing: 'border-box' }}>
        {/* Hero / Photo Grid */}
        {heroImage && (
          <div
            className="store-photo-grid"
            style={
              thumbImages.length === 0
                ? { gridTemplateColumns: '1fr', gridTemplateRows: '1fr' }
                : undefined
            }
          >
            <div className="store-grid-hero" style={{ cursor: 'pointer' }} onClick={() => setShowAllPhotosModal(true)}>
              <img
                src={heroImage}
                alt={storeDetail.storeName}
                className="store-grid-hero-img"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = STORE_FALLBACK_GALLERY[0];
                }}
              />
              <div className="store-sign">{storeDetail.storeName}</div>
              {thumbImages.length === 0 && galleryImages.length > 1 && (
                <button
                  type="button"
                  className="store-show-photos-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowAllPhotosModal(true);
                  }}
                >
                  <Camera size={14} /> Show photos ({galleryImages.length})
                </button>
              )}
            </div>

            {thumbImages.map((imgUrl, index) => {
              const isLast = index === thumbImages.length - 1;
              return (
                <div
                  key={`${imgUrl}-${index}`}
                  className={`store-grid-thumb ${isLast ? 'store-grid-last-thumb' : ''}`}
                  onClick={() => setShowAllPhotosModal(true)}
                >
                  <img
                    src={imgUrl}
                    alt={`${storeDetail.storeName} ${index + 2}`}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = STORE_FALLBACK_GALLERY[(index + 1) % STORE_FALLBACK_GALLERY.length];
                    }}
                  />
                  {isLast && (
                    <span className="store-grid-show-all">
                      <Camera size={13} /> All Photos ({galleryImages.length})
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Store Profile Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 20,
          }}
        >
          <div className="store-profile-main">
            {storeDetail.storeLogo && (
              <img
                src={storeDetail.storeLogo}
                alt={storeDetail.storeName}
                className="store-profile-logo"
              />
            )}
            <div className="store-profile-info">
              <p className="store-eyebrow">{storeDetail.storeCategory || 'Retail Store'}</p>
              <h1 className="store-profile-name">{storeDetail.storeName}</h1>
              {storeDetail.storeLocation && (
                <p className="store-profile-address">
                  <MapPin size={15} color="#b45309" />
                  <span>{storeDetail.storeLocation}</span>
                </p>
              )}
              <p className="store-profile-timing">
                <Star size={15} color="#f59e0b" fill="#f59e0b" />
                <span>
                  {totalReviews > 0
                    ? `${averageRating.toFixed(1)} (${totalReviews} ${totalReviews === 1 ? 'review' : 'reviews'})`
                    : 'No reviews yet'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Content Tabs */}
        <section className="store-content-section">
          <div className="store-detail-tabs">
            <button
              type="button"
              className={`store-detail-tab ${activeTab === 'products' ? 'active' : ''}`}
              onClick={() => setActiveTab('products')}
            >
              Products ({products.length})
            </button>
            <button
              type="button"
              className={`store-detail-tab ${activeTab === 'catalogue' ? 'active' : ''}`}
              onClick={() => setActiveTab('catalogue')}
            >
              Catalogue ({storeDetail.eventCatalogue?.length || 0})
            </button>
            <button
              type="button"
              className={`store-detail-tab ${activeTab === 'offers' ? 'active' : ''}`}
              onClick={() => setActiveTab('offers')}
            >
              Offers
            </button>
            <button
              type="button"
              className={`store-detail-tab ${activeTab === 'about' ? 'active' : ''}`}
              onClick={() => setActiveTab('about')}
            >
              About Store
            </button>
          </div>

          {/* Products Tab */}
          {activeTab === 'products' && (
            <div>
              <div className="store-section-heading">
                <p className="store-eyebrow">Shop Online</p>
                <h2>Available Products</h2>
              </div>

              {products.length === 0 ? (
                <div className="store-empty-state">
                  No products are listed in the catalog for {storeDetail.storeName} right now.
                </div>
              ) : (
                <div className="store-catalogue-grid">
                  {products.map((product) => {
                    const isOutOfStock = Number(product.availableQuantity || 0) <= 0;
                    return (
                      <div key={product.productId || product.productName} className="store-catalogue-card">
                        {product.productImage && (
                          <img
                            src={product.productImage}
                            alt={product.productName}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = STORE_FALLBACK_GALLERY[0];
                            }}
                          />
                        )}
                        <div className="catalogue-card-copy">
                          <span>{product.subcategoryId || storeDetail.storeCategory}</span>
                          <h3>{product.productName}</h3>
                          <p style={{ marginBottom: 10 }}>{product.productDescription}</p>

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'baseline',
                              gap: 8,
                              marginBottom: 8,
                            }}
                          >
                            <strong style={{ color: '#b45309', fontSize: 18 }}>
                              ₹{Number(product.productPrice || 0).toLocaleString('en-IN')}
                            </strong>
                            {product.originalPrice &&
                              Number(product.originalPrice) > Number(product.productPrice) && (
                                <span
                                  style={{
                                    textDecoration: 'line-through',
                                    color: '#71717a',
                                    fontSize: 13,
                                    textTransform: 'none',
                                    letterSpacing: 'normal',
                                  }}
                                >
                                  ₹{Number(product.originalPrice).toLocaleString('en-IN')}
                                </span>
                              )}
                          </div>

                          {product.productLocation && (
                            <div style={{ fontSize: 12, color: '#71717a', fontWeight: 500 }}>
                              {product.productLocation}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Catalogue Tab */}
          {activeTab === 'catalogue' && (
            <div>
              <div className="store-section-heading">
                <p className="store-eyebrow">Lookbook</p>
                <h2>Store Catalogue</h2>
              </div>

              {!storeDetail.eventCatalogue || storeDetail.eventCatalogue.length === 0 ? (
                <div className="store-empty-state">No catalogue items added for this store yet.</div>
              ) : (
                <div className="store-catalogue-grid">
                  {storeDetail.eventCatalogue.map((item, idx) => {
                    const img = typeof item === 'string' ? item : item?.image || item?.url || '';
                    const title = item?.title || '';
                    const desc = item?.description || '';
                    return (
                      <div key={`${img}-${idx}`} className="store-catalogue-card">
                        {img && (
                          <img
                            src={img}
                            alt={title || `${storeDetail.storeName} catalogue ${idx + 1}`}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = STORE_FALLBACK_GALLERY[idx % STORE_FALLBACK_GALLERY.length];
                            }}
                          />
                        )}
                        {(title || desc) && (
                          <div className="catalogue-card-copy">
                            {title && <h3>{title}</h3>}
                            {desc && <p>{desc}</p>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Offers Tab */}
          {activeTab === 'offers' && (
            <div>
              <div className="store-section-heading">
                <p className="store-eyebrow">Deals</p>
                <h2>Store Offers</h2>
              </div>

              {storeDetail.offer ? (
                <div className="store-offer-grid">
                  <div className="store-offer-card">
                    <span className="offer-label">Active In-Store Offer</span>
                    <h3>{storeDetail.offer}</h3>
                    <p>Valid at {storeDetail.storeName}</p>
                  </div>
                </div>
              ) : (
                <div className="store-empty-state">No active offers listed right now.</div>
              )}
            </div>
          )}

          {/* About Tab */}
          {activeTab === 'about' && (
            <div className="store-about-panel">
              <div>
                <p className="store-eyebrow">About</p>
                <h2>{storeDetail.storeName}</h2>
                <p className="store-about-description">
                  {storeDetail.eventDescription || 'No store description available.'}
                </p>
                <ul className="store-highlights">
                  {storeDetail.storeCategory && <li>Category: {storeDetail.storeCategory}</li>}
                  {storeDetail.storeLocation && <li>Location: {storeDetail.storeLocation}</li>}
                  {storeDetail.offer && <li>Current Offer: {storeDetail.offer}</li>}
                </ul>
                {storeHours.length > 0 && (
                  <div style={{ marginTop: 18 }}>
                    <p className="store-eyebrow" style={{ marginBottom: 8 }}>Store Hours</p>
                    <ul className="store-highlights">
                      {storeHours.map((h, idx) => {
                        const day = h.day_of_week || h.dayOfWeek || '';
                        const closed = Boolean(h.closed);
                        const open = String(h.open_time || h.opening_time || h.openingTime || '').slice(0, 5);
                        const close = String(h.close_time || h.closing_time || h.closingTime || '').slice(0, 5);
                        return (
                          <li key={`${day}-${idx}`}>
                            <strong>{day}:</strong>{' '}
                            {closed ? 'Closed' : (open && close ? `${open} - ${close}` : 'Open')}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
              {storeDetail.storeLogo && (
                <img
                  src={storeDetail.storeLogo}
                  alt={storeDetail.storeName}
                  className="store-about-image"
                />
              )}
            </div>
          )}
        </section>

        {/* Ratings & Reviews Section (Modern Universal Hub) */}
        <ReviewsSection
          targetId={storeDetail.id || storeId}
          targetName={storeDetail.storeName || "Store"}
          categoryName="Store"
          hideInviteStrip
          allowDelete
          onRatingUpdate={(newAvg, cnt) => {
            setStoreDetail((prev) => {
              if (!prev) return prev;
              if (
                prev.rating === newAvg &&
                prev.reviews === cnt &&
                prev.ratingSummary?.averageRating === newAvg &&
                prev.ratingSummary?.totalReviews === cnt
              ) {
                return prev;
              }
              return {
                ...prev,
                rating: newAvg,
                reviews: cnt,
                ratingSummary: {
                  ...prev.ratingSummary,
                  averageRating: newAvg,
                  totalReviews: cnt,
                },
              };
            });
          }}
        />

        {/* All Photos Modal */}
        {showAllPhotosModal && createPortal(
          <div className="store-photos-modal-overlay" onClick={() => setShowAllPhotosModal(false)}>
            <div className="store-photos-modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="store-photos-modal-header">
                <h3>{storeDetail.storeName} Gallery</h3>
                <button
                  type="button"
                  className="store-photos-modal-close"
                  onClick={() => setShowAllPhotosModal(false)}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="store-photos-modal-grid">
                {galleryImages.map((imgUrl, idx) => (
                  <div key={`${imgUrl}-${idx}`} className="store-photos-modal-item">
                    <img
                      src={imgUrl}
                      alt={`${storeDetail.storeName} ${idx + 1}`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = STORE_FALLBACK_GALLERY[idx % STORE_FALLBACK_GALLERY.length];
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Review Modal handled inside ReviewsSection */}

      </div>
      <Footer />
    </div>
  );
};

export default StoreDetail;
