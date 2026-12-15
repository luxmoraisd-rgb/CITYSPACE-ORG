import { useState, useMemo } from 'react';
import './AllActivities.css';
import ActivityCard from '../ActivityCard/ActivityCard';
import ActivityFilterBar from '../ActivityFilterBar/ActivityFilterBar';
import ActivityFilterModal from '../ActivityFilterModal/ActivityFilterModal';

function SkeletonCard() {
  return (
    <div className="aa-skeleton">
      <div className="aa-skeleton-img" />
      <div className="aa-skeleton-body">
        <div className="aa-skeleton-line medium" />
        <div className="aa-skeleton-line short" />
        <div className="aa-skeleton-line short" />
      </div>
    </div>
  );
}

const DEFAULT_FILTERS = {
  sortBy: '',
  days: [],
  distances: [],
  tags: [],
  priceRanges: [],
};

export default function AllActivities({
  activities = [],
  activeCategory = null,
  onClear,
  onClearCategory,
  loading = false
}) {
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [modalFilters, setModalFilters] = useState(DEFAULT_FILTERS);

  // Remove a single active filter tag
  const handleRemoveFilter = (type, value) => {
    setModalFilters((prev) => {
      if (type === 'sortBy') {
        return { ...prev, sortBy: '' };
      }
      return {
        ...prev,
        [type]: (prev[type] || []).filter((item) => item !== value),
      };
    });
  };

  // Reset all filters in modal & bar
  const handleResetFilters = () => {
    setModalFilters(DEFAULT_FILTERS);
  };

  const handleResetAll = () => {
    handleResetFilters();
    if (onClearCategory) onClearCategory();
    if (onClear) onClear();
  };

  // Compute total active filter count
  const modalFilterCount = useMemo(() => {
    return (
      (modalFilters.sortBy ? 1 : 0) +
      (modalFilters.days?.length || 0) +
      (modalFilters.distances?.length || 0) +
      (modalFilters.tags?.length || 0) +
      (modalFilters.priceRanges?.length || 0)
    );
  }, [modalFilters]);

  // Dynamic multi-filter matching
  const filteredActivities = useMemo(() => {
    let result = [...activities];

    // 1. Category from page or URL
    if (activeCategory) {
      const targetCat = activeCategory.toLowerCase();
      result = result.filter(
        (a) =>
          a.category?.toLowerCase() === targetCat ||
          a.tags?.some((t) => t.toLowerCase() === targetCat) ||
          a.title?.toLowerCase().includes(targetCat)
      );
    }

    // 2. Days (When) filter - multi-select OR
    if (modalFilters.days && modalFilters.days.length > 0) {
      result = result.filter(
        (a) =>
          Array.isArray(a.days) &&
          a.days.some((d) => modalFilters.days.includes(d.toLowerCase()))
      );
    }

    // 3. Distance filter - maximum allowed distance from selected options
    if (modalFilters.distances && modalFilters.distances.length > 0) {
      const maxAllowedDist = Math.max(...modalFilters.distances);
      result = result.filter(
        (a) => typeof a.distance === 'number' && a.distance <= maxAllowedDist
      );
    }

    // 4. Tags / Activities filter - multi-select OR
    if (modalFilters.tags && modalFilters.tags.length > 0) {
      result = result.filter((a) => {
        return modalFilters.tags.some((selectedTag) => {
          const lowerTag = selectedTag.toLowerCase();
          const inTags = a.tags?.some((t) => t.toLowerCase() === lowerTag);
          const inCat = a.category?.toLowerCase() === lowerTag;
          const inTitle = a.title?.toLowerCase().includes(lowerTag);
          return inTags || inCat || inTitle;
        });
      });
    }

    // 5. Price Ranges - multi-select OR
    if (modalFilters.priceRanges && modalFilters.priceRanges.length > 0) {
      result = result.filter((a) => {
        return modalFilters.priceRanges.some((range) => {
          if (range === 'under-500') return a.price < 500;
          if (range === '500-1000') return a.price >= 500 && a.price <= 1000;
          if (range === 'above-1000') return a.price > 1000;
          return false;
        });
      });
    }

    // 6. Sorting
    if (modalFilters.sortBy === 'rating-desc') {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (modalFilters.sortBy === 'price-asc') {
      result.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (modalFilters.sortBy === 'price-desc') {
      result.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (modalFilters.sortBy === 'distance-asc') {
      result.sort((a, b) => (a.distance || 0) - (b.distance || 0));
    }

    return result;
  }, [activities, activeCategory, modalFilters]);

  const hasAnyFilter = Boolean(activeCategory) || modalFilterCount > 0;

  return (
    <section className="aa-section" id="all-activities-section">
      {/* Title */}
      <div className="aa-header">
        <div className="aa-title-group">
          <h2 className="aa-title">
            {activeCategory ? activeCategory : 'All Activities'}
          </h2>
          {activeCategory && (
            <span className="aa-active-cat-pill">
              Filtered Category
            </span>
          )}
        </div>
        <div className="aa-header-actions">
          {hasAnyFilter && (
            <button
              type="button"
              className="aa-clear-btn"
              onClick={handleResetAll}
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Active filter chips */}
      <ActivityFilterBar
        activeFilters={modalFilters}
        onRemoveFilter={handleRemoveFilter}
        onClearAll={handleResetFilters}
      />

      {/* Grid */}
      <div className="aa-grid">
        {loading ? (
          Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
        ) : filteredActivities.length === 0 ? (
          <div className="aa-empty">
            <div className="aa-empty-icon">🎯</div>
            <p className="aa-empty-text">
              No activities found{activeCategory ? ` in ${activeCategory}` : ''}
            </p>
            <p className="aa-empty-sub">
              Try adjusting your filters or click Reset Filters.
            </p>
            <button
              type="button"
              className="aa-clear-btn"
              style={{ marginTop: '12px' }}
              onClick={handleResetAll}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredActivities.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} />
          ))
        )}
      </div>

      {/* Modal Filter popup with multi-select support */}
      <ActivityFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        currentFilters={modalFilters}
        onApply={(updated) => setModalFilters(updated)}
        onReset={handleResetFilters}
      />
    </section>
  );
}