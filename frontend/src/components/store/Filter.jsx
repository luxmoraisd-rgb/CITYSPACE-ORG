import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import './Filter.css';

export const useStoreFilters = (stores = [], dbCategories = []) => {
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [sortBy, setSortBy] = useState('default');
  const [onlyOffers, setOnlyOffers] = useState(false);

  const modalCategories = useMemo(() => {
    const fromDb = (Array.isArray(dbCategories) ? dbCategories : [])
      .map((c) => (typeof c === 'string' ? c : c?.name || c?.categoryName))
      .filter(Boolean);
    const fromStores = (Array.isArray(stores) ? stores : [])
      .map((s) => s?.category || s?.storeCategory)
      .filter(Boolean);
    return Array.from(new Set([...fromDb, ...fromStores]));
  }, [dbCategories, stores]);

  const filteredStores = useMemo(() => {
    let list = Array.isArray(stores) ? [...stores] : [];

    if (selectedCategories.length > 0) {
      const selectedLower = new Set(selectedCategories.map((c) => c.toLowerCase()));
      list = list.filter((store) => {
        const cat = (store?.category || store?.storeCategory || '').toLowerCase();
        return selectedLower.has(cat);
      });
    }

    if (onlyOffers) {
      list = list.filter((store) => Boolean(store?.offer || store?.offerText));
    }

    if (sortBy === 'name-asc') {
      list.sort((a, b) => (a?.name || '').localeCompare(b?.name || ''));
    } else if (sortBy === 'name-desc') {
      list.sort((a, b) => (b?.name || '').localeCompare(a?.name || ''));
    }

    return list;
  }, [stores, selectedCategories, onlyOffers, sortBy]);

  const resetFilters = () => {
    setSelectedCategories([]);
    setSortBy('default');
    setOnlyOffers(false);
  };

  return {
    selectedCategories,
    setSelectedCategories,
    sortBy,
    setSortBy,
    onlyOffers,
    setOnlyOffers,
    modalCategories,
    filteredStores,
    resetFilters,
  };
};

const Filter = ({
  selectedCategories,
  setSelectedCategories,
  sortBy,
  setSortBy,
  onlyOffers,
  setOnlyOffers,
  modalCategories = [],
  resetFilters,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('category');
  const [draftCategories, setDraftCategories] = useState(selectedCategories);
  const [draftSortBy, setDraftSortBy] = useState(sortBy);
  const [draftOnlyOffers, setDraftOnlyOffers] = useState(onlyOffers);

  useEffect(() => {
    if (modalOpen) {
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = origOverflow;
      };
    }
  }, [modalOpen]);

  const openModal = () => {
    setDraftCategories(selectedCategories);
    setDraftSortBy(sortBy);
    setDraftOnlyOffers(onlyOffers);
    setModalOpen(true);
  };

  const toggleDraftCategory = (categoryName) => {
    setDraftCategories((prev) =>
      prev.includes(categoryName)
        ? prev.filter((item) => item !== categoryName)
        : [...prev, categoryName]
    );
  };

  const handleApply = () => {
    setSelectedCategories(draftCategories);
    setSortBy(draftSortBy);
    setOnlyOffers(draftOnlyOffers);
    setModalOpen(false);
  };

  const handleClear = () => {
    setDraftCategories([]);
    setDraftSortBy('default');
    setDraftOnlyOffers(false);
    resetFilters();
    setModalOpen(false);
  };

  const activeCount =
    selectedCategories.length + (onlyOffers ? 1 : 0) + (sortBy !== 'default' ? 1 : 0);

  return (
    <>
      <div className="store-filters">
        <button type="button" className="filter-btn" onClick={openModal}>
          <SlidersHorizontal size={15} style={{ marginRight: 8 }} />
          Filters {activeCount > 0 ? `(${activeCount})` : ''}
        </button>

        {activeCount > 0 && (
          <button type="button" className="filter-btn" onClick={resetFilters}>
            Clear All
          </button>
        )}
      </div>

      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="filter-modal-overlay" onClick={() => setModalOpen(false)}>
            <div className="filter-modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="filter-modal-header">
                <h3>Filter Stores</h3>
                <button
                  type="button"
                  className="close-modal-btn"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close filters"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="filter-modal-body">
                <div className="filter-modal-sidebar">
                  <button
                    type="button"
                    className={`sidebar-tab ${activeTab === 'category' ? 'active' : ''}`}
                    onClick={() => setActiveTab('category')}
                  >
                    Categories
                  </button>
                  <button
                    type="button"
                    className={`sidebar-tab ${activeTab === 'offers' ? 'active' : ''}`}
                    onClick={() => setActiveTab('offers')}
                  >
                    Offers & Deals
                  </button>
                  <button
                    type="button"
                    className={`sidebar-tab ${activeTab === 'sort' ? 'active' : ''}`}
                    onClick={() => setActiveTab('sort')}
                  >
                    Sort By
                  </button>
                </div>

                <div className="filter-modal-options">
                  {activeTab === 'category' && (
                    <>
                      {modalCategories.length === 0 ? (
                        <p style={{ color: '#71717a', fontSize: 14 }}>
                          No store categories available.
                        </p>
                      ) : (
                        modalCategories.map((categoryName) => (
                          <label key={categoryName} className="filter-checkbox-label">
                            <input
                              type="checkbox"
                              checked={draftCategories.includes(categoryName)}
                              onChange={() => toggleDraftCategory(categoryName)}
                            />
                            <span>{categoryName}</span>
                          </label>
                        ))
                      )}
                    </>
                  )}

                  {activeTab === 'offers' && (
                    <label className="filter-checkbox-label">
                      <input
                        type="checkbox"
                        checked={draftOnlyOffers}
                        onChange={(e) => setDraftOnlyOffers(e.target.checked)}
                      />
                      <span>Show only stores with active offers</span>
                    </label>
                  )}

                  {activeTab === 'sort' && (
                    <>
                      <label className="filter-checkbox-label">
                        <input
                          type="checkbox"
                          checked={draftSortBy === 'default'}
                          onChange={() => setDraftSortBy('default')}
                        />
                        <span>Relevance (Default)</span>
                      </label>
                      <label className="filter-checkbox-label">
                        <input
                          type="checkbox"
                          checked={draftSortBy === 'name-asc'}
                          onChange={() => setDraftSortBy('name-asc')}
                        />
                        <span>Store Name: A to Z</span>
                      </label>
                      <label className="filter-checkbox-label">
                        <input
                          type="checkbox"
                          checked={draftSortBy === 'name-desc'}
                          onChange={() => setDraftSortBy('name-desc')}
                        />
                        <span>Store Name: Z to A</span>
                      </label>
                    </>
                  )}
                </div>
              </div>

              <div className="filter-modal-footer">
                <button type="button" className="clear-filters-btn" onClick={handleClear}>
                  Clear All
                </button>
                <button type="button" className="apply-filters-btn" onClick={handleApply}>
                  Apply Filters
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default Filter;
