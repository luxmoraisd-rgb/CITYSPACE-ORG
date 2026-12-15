import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiMapPin, FiStar } from 'react-icons/fi';
import './ActivityCategoryPage.css';
import ActivityCard from '../ActivityCard/ActivityCard';
import { filterByCategory, getActivityCategories } from '../../../api/activityApi';
import { useLocationContext } from '../../home/LocationContext';
import { extractCityName } from '../../../utils/location';

export default function ActivityCategoryPage() {
  const { categoryName } = useParams();
  const navigate = useNavigate();
  const { selectedLocation, detectedLocation, coordinates } = useLocationContext();

  const activeCity = extractCityName(selectedLocation || detectedLocation || 'Chennai', 'Chennai') || 'Chennai';
  const decodedCategory = decodeURIComponent(categoryName || '');

  const [activeFilter, setActiveFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recommended');
  const [categories, setCategories] = useState([]);
  const [allActivities, setAllActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch category activities & category meta directly from backend via Axios
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const locationOptions = {
      location: activeCity,
      latitude: coordinates?.latitude,
      longitude: coordinates?.longitude
    };

    Promise.all([
      filterByCategory(decodedCategory, locationOptions),
      getActivityCategories(coordinates?.latitude, coordinates?.longitude, 50, activeCity)
    ])
      .then(([acts, cats]) => {
        if (!cancelled) {
          setAllActivities(Array.isArray(acts) ? acts : []);
          setCategories(Array.isArray(cats) ? cats : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Error fetching category activities from backend:', err);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [decodedCategory, activeCity, coordinates?.latitude, coordinates?.longitude]);

  const currentCategoryObj = useMemo(() => {
    return (
      categories.find(
        (c) => c.name.toLowerCase() === decodedCategory.toLowerCase()
      ) || {
        name: decodedCategory,
        emoji: '🎯',
        gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        description: `Explore the top-rated ${decodedCategory} experiences in ${activeCity}.`
      }
    );
  }, [categories, decodedCategory, activeCity]);

  // Filter activities related to this category
  const relatedActivities = useMemo(() => {
    const targetCat = decodedCategory.toLowerCase();

    let items = allActivities.filter((act) => {
      const matchCat = act.category?.toLowerCase() === targetCat;
      const matchTag = act.tags?.some((t) => t.toLowerCase() === targetCat);
      const matchTitle = act.title?.toLowerCase().includes(targetCat);
      return matchCat || matchTag || matchTitle;
    });

    // Apply quick filters
    if (activeFilter === 'under-5km') {
      items = items.filter((a) => typeof a.distance === 'number' && a.distance <= 5);
    } else if (activeFilter === 'today') {
      items = items.filter((a) => Array.isArray(a.days) && a.days.includes('today'));
    } else if (activeFilter === 'weekend') {
      items = items.filter((a) => Array.isArray(a.days) && a.days.includes('weekend'));
    } else if (activeFilter === 'budget') {
      items = items.filter((a) => (a.price || 0) <= 500);
    }

    // Apply sorting
    if (sortBy === 'rating') {
      items.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === 'price-low') {
      items.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price-high') {
      items.sort((a, b) => (b.price || 0) - (a.price || 0));
    }

    return items;
  }, [allActivities, decodedCategory, activeFilter, sortBy]);

  // Scroll to top on category change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveFilter('all');
    setSortBy('recommended');
  }, [categoryName]);

  return (
    <div className="acp-wrapper">
      {/* ── Top Bar with Back Button ── */}
      <div className="acp-top-bar">
        <button
          className="acp-back-btn"
          onClick={() => navigate('/activities')}
          aria-label="Back to Activities"
        >
          <FiArrowLeft />
          <span>Back to Activities</span>
        </button>

        <div className="acp-breadcrumb">
          Activities / <span>{currentCategoryObj.name}</span>
        </div>
      </div>

      {/* ── Category Banner ── */}
      <section className="acp-banner">
        <div className="acp-banner-overlay" />
        <div className="acp-banner-content">
          <div
            className="acp-category-icon"
            style={{ background: currentCategoryObj.gradient }}
          >
            {currentCategoryObj.emoji}
          </div>

          <div className="acp-banner-info">
            <span className="acp-banner-tag">Category Details</span>
            <h1 className="acp-banner-title">{currentCategoryObj.name}</h1>
            <p className="acp-banner-desc">{currentCategoryObj.description}</p>

            <div className="acp-banner-stats">
              <div className="acp-banner-stat-item">
                <FiMapPin />
                <span>{selectedLocation || 'All Locations'}</span>
              </div>
              <div className="acp-banner-stat-item">
                <FiStar />
                <span>Top Rated Venues</span>
              </div>
              <div className="acp-banner-stat-item">
                <strong>{relatedActivities.length}</strong>
                <span>Activities Found</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Category Switcher Tabs ── */}
      <div className="acp-switcher-wrap">
        <div className="acp-switcher">
          {categories.map((cat, idx) => {
            const isCurrent = cat.name.toLowerCase() === decodedCategory.toLowerCase();
            return (
              <button
                key={cat.id || cat.name || idx}
                className={`acp-switch-chip ${isCurrent ? 'is-active' : ''}`}
                onClick={() =>
                  navigate(`/activities/category/${encodeURIComponent(cat.name)}`)
                }
              >
                <span>{cat.emoji}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Main Content Area ── */}
      <div className="acp-container">
        {/* Controls & Filter row */}
        <div className="acp-controls-row">
          <span className="acp-result-count">
            Showing {relatedActivities.length} {currentCategoryObj.name} Experiences
          </span>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All' },
              { id: 'under-5km', label: 'Under 5 km' },
              { id: 'today', label: 'Available Today' },
              { id: 'weekend', label: 'This Weekend' },
              { id: 'budget', label: 'Under ₹500' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`acp-switch-chip ${activeFilter === f.id ? 'is-active' : ''}`}
                onClick={() => setActiveFilter(f.id)}
              >
                {f.label}
              </button>
            ))}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="acp-switch-chip"
              style={{ padding: '6px 12px', outline: 'none' }}
              aria-label="Sort by"
            >
              <option value="recommended">Featured</option>
              <option value="rating">Highest Rated</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Related Activity Cards Grid */}
        {loading ? (
          <div className="acp-loading" style={{ textAlign: 'center', padding: '3rem' }}>
            <p>Loading activities...</p>
          </div>
        ) : relatedActivities.length === 0 ? (
          <div className="acp-empty">
            <div className="acp-empty-emoji">🔍</div>
            <h3 className="acp-empty-title">No activities match your filter</h3>
            <p className="acp-empty-desc">
              Try switching your filter or explore other categories.
            </p>
            <button
              className="acp-empty-btn"
              onClick={() => setActiveFilter('all')}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="acp-grid">
            {relatedActivities.map((act) => (
              <ActivityCard key={act.id} activity={act} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
