import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import Filter, { useStoreFilters } from './Filter';
import { useLocationContext } from '../home/LocationContext';
import { extractCityName, matchesCityLocation } from '../../utils/location';
import {
  attachStoreHoursBanner,
  fetchStoreList,
  fetchStoreProducts,
  fetchStoresByCategory,
  fetchStoreCategories,
} from '../../api/storeApi';
import Footer from '../home/Footer';
import CommonHeroBanner from '../common/CommonHeroBanner';
import CategoryHeroBanner from '../common/CategoryHeroBanner';
import StoreListingCard from './StoreListingCard';
import storeBannerImg from '../../Assets/stores banner.jpg';
import './Store.css';

const Store = () => {
  const navigate = useNavigate();
  const { selectedLocation, detectedLocation, coordinates } = useLocationContext();
  const activeCity = extractCityName(selectedLocation || detectedLocation || 'Chennai', 'Chennai') || 'Chennai';

  const [stores, setStores] = useState([]);
  const [categories, setCategories] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadStoreData = async () => {
      setLoading(true);
      setError('');
      setActiveCategory(null);

      const hasCoords =
        Number.isFinite(coordinates?.latitude) && Number.isFinite(coordinates?.longitude);

      try {
        const [storeResult, categoryResult, productsResult] = await Promise.allSettled([
          fetchStoreList({
            location: activeCity,
            latitude: hasCoords ? coordinates.latitude : undefined,
            longitude: hasCoords ? coordinates.longitude : undefined,
            radius: 10,
          }),
          fetchStoreCategories({
            ...(hasCoords
              ? { latitude: coordinates.latitude, longitude: coordinates.longitude, radius: 10 }
              : {}),
            location: activeCity,
          }),
          fetchStoreProducts().catch(() => []),
        ]);

        if (!active) return;

        if (productsResult.status === 'fulfilled') {
          setAllProducts(Array.isArray(productsResult.value) ? productsResult.value : []);
        } else {
          setAllProducts([]);
        }

        if (storeResult.status === 'fulfilled') {
          let loadedStores = Array.isArray(storeResult.value) ? storeResult.value : [];
          if (activeCity) {
            loadedStores = loadedStores.filter((store) =>
              matchesCityLocation(store.storeLocation || store.location, activeCity)
            );
          }
          const withHours = await attachStoreHoursBanner(loadedStores);
          if (active) setStores(withHours);
        } else {
          setStores([]);
          setError('Unable to load stores from the server right now.');
        }

        if (categoryResult.status === 'fulfilled') {
          setCategories(Array.isArray(categoryResult.value) ? categoryResult.value : []);
        } else {
          setCategories([]);
        }
      } catch {
        if (active) {
          setStores([]);
          setCategories([]);
          setError('Unable to connect to the store backend.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadStoreData();
    return () => {
      active = false;
    };
  }, [activeCity, coordinates?.latitude, coordinates?.longitude]);

  const categoryImageByName = useMemo(() => {
    const map = new Map();
    stores.forEach((store) => {
      const catKey = (store.category || store.storeCategory || '').trim().toLowerCase();
      if (catKey && !map.has(catKey) && store.image) {
        map.set(catKey, store.image);
      }
    });
    return map;
  }, [stores]);

  const shouldLoopMarquee = categories && categories.length >= 4;

  // Ensure each group has enough items to comfortably exceed viewport width for endless seamless looping
  const marqueeCategories = useMemo(() => {
    if (!categories || categories.length === 0) return [];
    if (categories.length < 4) return categories;
    let list = categories;
    while (list.length < 12) {
      list = [...list, ...categories];
    }
    return list;
  }, [categories]);

  const {
    selectedCategories,
    setSelectedCategories,
    sortBy,
    setSortBy,
    onlyOffers,
    setOnlyOffers,
    modalCategories,
    filteredStores,
    resetFilters,
  } = useStoreFilters(stores, categories);

  const renderCategoryVisual = (category) => {
    const categoryName = typeof category === 'string' ? category : category?.name || '';
    const imageUrl =
      (typeof category === 'object' ? category?.image : '') ||
      categoryImageByName.get(categoryName.trim().toLowerCase());
    if (imageUrl) {
      return <img src={imageUrl} alt={categoryName} />;
    }
    return (
      <span
        style={{
          color: '#b45309',
          fontWeight: 700,
          fontSize: 22,
          fontFamily: "var(--cs-font-heading, 'Plus Jakarta Sans', sans-serif)",
        }}
      >
        {categoryName ? categoryName.charAt(0).toUpperCase() : <ShoppingBag size={24} />}
      </span>
    );
  };

  return (
    <div className="store-page-root">
      <CategoryHeroBanner category="stores" image={storeBannerImg} title="Stores" description="" tagline="" titleVariant="curtain" />

      <div className="store-page-container">
        {/* Categories Marquee Section (DB-only) */}
        <section className="store-categories-section">
          <h2>Shop by Category</h2>

          {loading ? (
            <p style={{ color: '#71717a' }}>Loading categories from database...</p>
          ) : categories.length === 0 ? (
            <p style={{ color: '#71717a' }}>
              No store categories available for {selectedLocation || 'your location'}.
            </p>
          ) : (
            <div className="category-marquee" aria-label="Shop by category">
              <div className={shouldLoopMarquee ? "category-marquee-track" : "category-marquee-track--single"}>
                {(shouldLoopMarquee ? [0, 1] : [0]).map((dupIdx) => (
                  <div key={dupIdx} className="category-marquee-group" aria-hidden={dupIdx === 1}>
                    {marqueeCategories.map((cat, idx) => {
                      const isSelected = activeCategory && activeCategory.toLowerCase() === String(cat.name || '').toLowerCase();
                      return (
                        <button
                          key={`grp-${dupIdx}-${cat.id || cat.name}-${idx}`}
                          type="button"
                          className={`category-card${isSelected ? ' active' : ''}`}
                          onClick={() => setActiveCategory((prev) => (prev && prev.toLowerCase() === String(cat.name || '').toLowerCase() ? null : cat.name))}
                          style={isSelected ? { outline: '2px solid #e5a935', borderRadius: '16px' } : undefined}
                        >
                          <div className="category-img-container">{renderCategoryVisual(cat)}</div>
                          <span className="category-name">{cat.name}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeCategory && (() => {
            const targetCat = activeCategory.trim().toLowerCase();
            const matchedProducts = allProducts.filter((p) => {
              const sub = String(p.subcategoryId || p.subcategory || '').trim().toLowerCase();
              if (sub !== targetCat) return false;
              if (activeCity && p.productLocation) {
                return matchesCityLocation(p.productLocation, activeCity);
              }
              if (activeCity && !p.productLocation && p.vendorId) {
                const vendorStore = stores.find(
                  (s) => s.vendorId === p.vendorId || s.id === `STORE_${p.vendorId}`
                );
                if (vendorStore) {
                  return matchesCityLocation(vendorStore.location || vendorStore.storeLocation, activeCity);
                }
                return false;
              }
              return true;
            });
            return (
              <div style={{ marginTop: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <h2 style={{ margin: 0 }}>
                    {matchedProducts.length} {matchedProducts.length === 1 ? 'Product' : 'Products'} in {activeCategory}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveCategory(null)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 999,
                      border: '1px solid rgba(229, 169, 53, 0.35)',
                      background: '#ffffff',
                      color: '#b45309',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Clear
                  </button>
                </div>
                {matchedProducts.length === 0 ? (
                  <p style={{ color: '#71717a' }}>No products found in {activeCategory} for {activeCity}.</p>
                ) : (
                  <div className="stores-grid">
                    {matchedProducts.map((prod) => {
                      return (
                        <StoreListingCard
                          key={prod.productId}
                          product={prod}
                          categoryTitle={activeCategory}
                          onOpen={(_, storeId) => {
                            if (storeId) navigate(`/store/${encodeURIComponent(storeId)}`);
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </section>

        {/* All Stores Section */}
        <section className="all-stores-section">
          <h2>
            All Stores{selectedLocation ? ` in ${selectedLocation}` : ''}
          </h2>

          {error ? (
            <p className="no-result">{error}</p>
          ) : loading ? (
            <p style={{ color: '#71717a' }}>Loading stores from database...</p>
          ) : filteredStores.length === 0 ? (
            <p style={{ color: '#71717a' }}>
              No active stores found matching your location or selected filters.
            </p>
          ) : (
            <div className="stores-grid">
              {filteredStores.map((store) => (
                <StoreListingCard
                  key={store.id}
                  store={store}
                  onOpen={(selectedStore, storeId) =>
                    navigate(`/store/${encodeURIComponent(storeId)}`, {
                      state: { store: selectedStore },
                    })
                  }
                />
              ))}
            </div>
          )}
        </section>
      </div>
      <Footer />
    </div>
  );
};

export default Store;
