import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FiX, FiCheck } from 'react-icons/fi';
import './ActivityFilterModal.css';

export const SORT_OPTIONS = [
  { id: 'rating-desc', label: 'Highest Rated' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'distance-asc', label: 'Nearest to Me' },
];

export const WHEN_OPTIONS = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'weekend', label: 'This Weekend' },
];

export const DISTANCE_OPTIONS = [
  { id: 5, label: 'Under 5 km' },
  { id: 10, label: 'Under 10 km' },
  { id: 15, label: 'Under 15 km' },
];

export const ACTIVITY_OPTIONS = [
  { id: 'Bowling', label: 'Bowling' },
  { id: 'Workshops', label: 'Workshops' },
  { id: 'Art & Craft Workshops', label: 'Art & Craft Workshops' },
  { id: 'Game Zones', label: 'Game Zones' },
  { id: 'Theme Parks', label: 'Theme Parks' },
  { id: 'Water Parks', label: 'Water Parks' },
  { id: 'Go-Kart', label: 'Go-Kart' },
  { id: 'Laser Tag', label: 'Laser Tag' },
  { id: 'Trampoline', label: 'Trampoline' },
  { id: 'Adventures', label: 'Adventures' },
  { id: 'Fitness', label: 'Fitness' },
  { id: 'E-Sports', label: 'E-Sports' },
];

export const PRICE_OPTIONS = [
  { id: 'under-500', label: 'Under ₹500' },
  { id: '500-1000', label: '₹500 - ₹1,000' },
  { id: 'above-1000', label: 'Above ₹1,000' },
];

export default function ActivityFilterModal({
  isOpen,
  onClose,
  currentFilters,
  onApply,
  onReset
}) {
  const [localFilters, setLocalFilters] = useState({
    sortBy: '',
    days: [],
    distances: [],
    tags: [],
    priceRanges: [],
  });

  // Sync with parent when opened
  useEffect(() => {
    if (isOpen) {
      setLocalFilters({
        sortBy: currentFilters?.sortBy || '',
        days: Array.isArray(currentFilters?.days) ? [...currentFilters.days] : [],
        distances: Array.isArray(currentFilters?.distances) ? [...currentFilters.distances] : [],
        tags: Array.isArray(currentFilters?.tags) ? [...currentFilters.tags] : [],
        priceRanges: Array.isArray(currentFilters?.priceRanges) ? [...currentFilters.priceRanges] : [],
      });
    }
  }, [isOpen, currentFilters]);

  // Lock body scroll while modal is open
  useEffect(() => {
    if (isOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Multi-select toggle for array filters
  const toggleArrayFilter = (field, id) => {
    setLocalFilters((prev) => {
      const arr = prev[field] || [];
      const exists = arr.includes(id);
      return {
        ...prev,
        [field]: exists ? arr.filter((item) => item !== id) : [...arr, id],
      };
    });
  };

  // Single-select toggle for sort
  const toggleSort = (id) => {
    setLocalFilters((prev) => ({
      ...prev,
      sortBy: prev.sortBy === id ? '' : id,
    }));
  };

  // Count total selected filters
  const selectedCount =
    (localFilters.sortBy ? 1 : 0) +
    localFilters.days.length +
    localFilters.distances.length +
    localFilters.tags.length +
    localFilters.priceRanges.length;

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const handleReset = () => {
    const emptyFilters = {
      sortBy: '',
      days: [],
      distances: [],
      tags: [],
      priceRanges: [],
    };
    setLocalFilters(emptyFilters);
    onReset();
  };

  return createPortal(
    <div className="afm-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="afm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="afm-header">
          <div className="afm-title-row">
            <h3 className="afm-title">Filters</h3>
            {selectedCount > 0 && (
              <span className="afm-active-count-badge">{selectedCount} Selected</span>
            )}
          </div>
          <button className="afm-close-btn" onClick={onClose} aria-label="Close">
            <FiX />
          </button>
        </div>

        {/* Body */}
        <div className="afm-body">
          {/* 1. When / Days (Multi-select) */}
          <div className="afm-group">
            <h4 className="afm-group-title">When</h4>
            <div className="afm-options-grid">
              {WHEN_OPTIONS.map((opt) => {
                const isActive = localFilters.days.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`afm-option-chip ${isActive ? 'is-active' : ''}`}
                    onClick={() => toggleArrayFilter('days', opt.id)}
                  >
                    {isActive && <FiCheck className="afm-chip-check" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Activities & Workshops (Multi-select) */}
          <div className="afm-group">
            <h4 className="afm-group-title">Activities &amp; Types</h4>
            <div className="afm-options-grid">
              {ACTIVITY_OPTIONS.map((opt) => {
                const isActive = localFilters.tags.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`afm-option-chip ${isActive ? 'is-active' : ''}`}
                    onClick={() => toggleArrayFilter('tags', opt.id)}
                  >
                    {isActive && <FiCheck className="afm-chip-check" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Distance (Multi-select) */}
          <div className="afm-group">
            <h4 className="afm-group-title">Distance</h4>
            <div className="afm-options-grid">
              {DISTANCE_OPTIONS.map((opt) => {
                const isActive = localFilters.distances.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`afm-option-chip ${isActive ? 'is-active' : ''}`}
                    onClick={() => toggleArrayFilter('distances', opt.id)}
                  >
                    {isActive && <FiCheck className="afm-chip-check" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Price Range (Multi-select) */}
          <div className="afm-group">
            <h4 className="afm-group-title">Price Range</h4>
            <div className="afm-options-grid">
              {PRICE_OPTIONS.map((opt) => {
                const isActive = localFilters.priceRanges.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`afm-option-chip ${isActive ? 'is-active' : ''}`}
                    onClick={() => toggleArrayFilter('priceRanges', opt.id)}
                  >
                    {isActive && <FiCheck className="afm-chip-check" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Sort By */}
          <div className="afm-group">
            <h4 className="afm-group-title">Sort By</h4>
            <div className="afm-options-grid">
              {SORT_OPTIONS.map((opt) => {
                const isActive = localFilters.sortBy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`afm-option-chip ${isActive ? 'is-active' : ''}`}
                    onClick={() => toggleSort(opt.id)}
                  >
                    {isActive && <FiCheck className="afm-chip-check" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="afm-footer">
          <button type="button" className="afm-reset-btn" onClick={handleReset}>
            Clear All
          </button>
          <button type="button" className="afm-apply-btn" onClick={handleApply}>
            {selectedCount > 0 ? `Apply Filters (${selectedCount})` : 'Apply Filters'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
