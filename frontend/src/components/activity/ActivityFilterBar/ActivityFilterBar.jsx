import { FiX } from 'react-icons/fi';
import './ActivityFilterBar.css';
import {
  SORT_OPTIONS,
  WHEN_OPTIONS,
  DISTANCE_OPTIONS,
  ACTIVITY_OPTIONS,
  PRICE_OPTIONS,
} from '../ActivityFilterModal/ActivityFilterModal';

export default function ActivityFilterBar({
  activeFilters = {},
  onRemoveFilter,
  onClearAll,
}) {
  // Collect all currently active filter items for visual tags
  const activeTags = [];

  if (activeFilters.sortBy) {
    const opt = SORT_OPTIONS.find((o) => o.id === activeFilters.sortBy);
    if (opt) {
      activeTags.push({
        type: 'sortBy',
        value: activeFilters.sortBy,
        label: opt.label,
      });
    }
  }

  (activeFilters.days || []).forEach((d) => {
    const opt = WHEN_OPTIONS.find((o) => o.id === d);
    activeTags.push({
      type: 'days',
      value: d,
      label: opt ? opt.label : d,
    });
  });

  (activeFilters.distances || []).forEach((dist) => {
    const opt = DISTANCE_OPTIONS.find((o) => o.id === dist);
    activeTags.push({
      type: 'distances',
      value: dist,
      label: opt ? opt.label : `Under ${dist} km`,
    });
  });

  (activeFilters.tags || []).forEach((tag) => {
    const opt = ACTIVITY_OPTIONS.find((o) => o.id === tag);
    activeTags.push({
      type: 'tags',
      value: tag,
      label: opt ? opt.label : tag,
    });
  });

  (activeFilters.priceRanges || []).forEach((pr) => {
    const opt = PRICE_OPTIONS.find((o) => o.id === pr);
    activeTags.push({
      type: 'priceRanges',
      value: pr,
      label: opt ? opt.label : pr,
    });
  });

  return (
    <div className="afb-container">
      {/* Active filter tags (can be removed with one click) */}
      {activeTags.map((tag) => (
        <button
          key={`${tag.type}-${tag.value}`}
          type="button"
          className="afb-pill afb-active-tag"
          onClick={() => onRemoveFilter && onRemoveFilter(tag.type, tag.value)}
          title={`Remove ${tag.label} filter`}
        >
          <span>{tag.label}</span>
          <FiX className="afb-remove-icon" />
        </button>
      ))}

      {/* Quick Clear All button if any filters applied */}
      {activeTags.length > 0 && onClearAll && (
        <button
          type="button"
          className="afb-clear-all-link"
          onClick={onClearAll}
          title="Clear all active filters"
        >
          Clear All
        </button>
      )}
    </div>
  );
}