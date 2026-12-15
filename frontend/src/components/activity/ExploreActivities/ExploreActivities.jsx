import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import './ExploreActivities.css';

export default function ExploreActivities({ categories = [], activeCategory, onSelect }) {
  const navigate = useNavigate();

  const handleCardClick = (catName) => {
    if (onSelect) {
      onSelect(catName);
    } else {
      navigate(`/activities/category/${encodeURIComponent(catName)}`);
    }
  };

  const uniqueCategories = useMemo(() => {
    const seenNames = new Set();
    return (Array.isArray(categories) ? categories : []).filter((category) => {
      const name = String(category?.name || '').trim();
      const normalizedName = name.toLowerCase();
      if (!normalizedName || seenNames.has(normalizedName)) return false;
      seenNames.add(normalizedName);
      return true;
    });
  }, [categories]);

  const renderCard = (cat, uniqueKey) => {
    const isActive = Boolean(
      activeCategory &&
      cat.name &&
      activeCategory.toLowerCase() === cat.name.toLowerCase()
    );
    const imageUrl = cat.image || '';

    return (
      <button
        key={uniqueKey}
        type="button"
        className={`ea-cat-card ${isActive ? 'ea-active' : ''}`}
        onClick={() => handleCardClick(cat.name)}
        aria-pressed={isActive}
        title={`Explore ${cat.name}`}
      >
        <div className="ea-cat-img-container">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={cat.name}
              className="ea-cat-img"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.parentElement?.querySelector('.ea-cat-fallback');
                if (fallback) fallback.style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className="ea-cat-fallback"
            style={{ display: imageUrl ? 'none' : 'flex' }}
          >
            {cat.emoji || '🎯'}
          </div>
        </div>
        <span className="ea-cat-name">{cat.name}</span>
      </button>
    );
  };

  if (uniqueCategories.length === 0) {
    return null;
  }

  return (
    <section className="ea-section">
      <div className="ea-header-row">
        <h2 className="ea-section-title">Explore Activities</h2>
      </div>

      <div className="ea-category-scroll" aria-label="Explore categories">
        <div className="ea-category-track">
          <div className="ea-category-list">
            {uniqueCategories.map((cat) => renderCard(cat, cat.id || cat.name))}
          </div>
        </div>
      </div>
    </section>
  );
}
