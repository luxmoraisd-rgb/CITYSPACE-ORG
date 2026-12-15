import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLocationContext } from '../home/LocationContext';
import { attachStoreHoursBanner, fetchStoreList, fetchStoreProducts, fetchStoresByCategory, fetchStoresByFilter } from '../../api/storeApi';
import { extractCityName, matchesCityLocation } from '../../utils/location';
import Footer from '../home/Footer';
import StoreListingCard from './StoreListingCard';
import './CategoryList.css';

const CategoryList = () => {
  const { category } = useParams();
  const navigate = useNavigate();
  const { selectedLocation, coordinates } = useLocationContext();

  const categoryTitle = decodeURIComponent(category || 'Stores');

  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [onlyOffers, setOnlyOffers] = useState(false);

  useEffect(() => {
    let active = true;

    const loadCategoryStores = async () => {
      setLoading(true);
      setError('');

      try {
        let result = [];
        const lowerTitle = categoryTitle.trim().toLowerCase();

        if (lowerTitle === 'stores' || lowerTitle === 'all' || lowerTitle === 'all stores') {
          const hasCoords =
            Number.isFinite(coordinates?.latitude) && Number.isFinite(coordinates?.longitude);
          result = await fetchStoreList({
            location: selectedLocation || 'Chennai',
            latitude: hasCoords ? coordinates.latitude : undefined,
            longitude: hasCoords ? coordinates.longitude : undefined,
            radius: 10,
          });
          if (result.length === 0 && !hasCoords && (!selectedLocation || selectedLocation === 'Chennai')) {
            result = await fetchStoresByCategory('Stores');
          }
        } else {
          const [matchedStores, allProducts] = await Promise.all([
            fetchStoresByFilter(categoryTitle.trim()),
            fetchStoreProducts().catch(() => []),
          ]);
          result = matchedStores;
          const activeCity = extractCityName(selectedLocation || 'Chennai', 'Chennai');
          const matchingProducts = (Array.isArray(allProducts) ? allProducts : []).filter((p) => {
            const sub = String(p.subcategoryId || p.subcategory || '').trim().toLowerCase();
            if (sub !== lowerTitle) return false;
            if (activeCity && p.productLocation) {
              return matchesCityLocation(p.productLocation, activeCity);
            }
            return true;
          });
          if (active) setProducts(matchingProducts);
        }

        if (active) {
          const withHours = await attachStoreHoursBanner(Array.isArray(result) ? result : []);
          if (active) setStores(withHours);
          if (lowerTitle === 'stores' || lowerTitle === 'all' || lowerTitle === 'all stores') {
            setProducts([]);
          }
        }
      } catch {
        if (active) {
          setStores([]);
          setError('Unable to load stores for this category right now.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCategoryStores();
    return () => {
      active = false;
    };
  }, [categoryTitle, selectedLocation, coordinates?.latitude, coordinates?.longitude]);

  const displayedStores = useMemo(
    () => (onlyOffers ? stores.filter((s) => Boolean(s.offer || s.offerText)) : stores),
    [stores, onlyOffers]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 26%, #ffffff 60%, #ffffff 100%)' }}>
      <div className="category-list-page" style={{ flex: '1 0 auto', width: '100%', boxSizing: 'border-box' }}>
        <header className="category-header">
          <h1 className="category-title">{categoryTitle}</h1>
          <p className="category-subtitle">
            Browse verified {categoryTitle} stores from CitySpace database
          </p>
        </header>

        <div className="category-filters-row">
          <button
            type="button"
            className={`filter-pill ${!onlyOffers ? 'highlight-pill' : ''}`}
            onClick={() => setOnlyOffers(false)}
          >
            All ({stores.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${onlyOffers ? 'highlight-pill' : ''}`}
            onClick={() => setOnlyOffers((prev) => !prev)}
          >
            With Offers
          </button>
        </div>

        {loading ? (
          <div className="category-list-loading">Loading stores...</div>
        ) : error ? (
          <div className="category-no-stores">
            <p>{error}</p>
            <button
              type="button"
              className="category-clear-filters"
              style={{ color: '#18181b' }}
              onClick={() => navigate('/stores')}
            >
              Back to Stores
            </button>
          </div>
        ) : displayedStores.length === 0 && products.length === 0 ? (
          <div className="category-no-stores">
            <p>No stores found for "{categoryTitle}".</p>
            {onlyOffers ? (
              <button
                type="button"
                className="category-clear-filters"
                style={{ color: '#18181b' }}
                onClick={() => setOnlyOffers(false)}
              >
                Show All in {categoryTitle}
              </button>
            ) : (
              <button
                type="button"
                className="category-clear-filters"
                style={{ color: '#18181b' }}
                onClick={() => navigate('/stores')}
              >
                Explore All Stores
              </button>
            )}
          </div>
        ) : (
          <>
            {products.length > 0 && (
              <div style={{ marginBottom: '28px' }}>
                <div className="category-results-header">
                  <h2>
                    {products.length} {products.length === 1 ? 'Product' : 'Products'} in {categoryTitle}
                  </h2>
                </div>
                <div className="category-stores-grid">
                  {products.map((prod) => {
                    return (
                      <StoreListingCard
                        key={prod.productId}
                        product={prod}
                        categoryTitle={categoryTitle}
                        onOpen={(_, storeId) => {
                          if (storeId) navigate(`/store/${encodeURIComponent(storeId)}`);
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}
            {displayedStores.length > 0 && (
              <>
                <div className="category-results-header">
              <h2>
                {displayedStores.length} {displayedStores.length === 1 ? 'Store' : 'Stores'} Available
              </h2>
            </div>

            <div className="category-stores-grid">
              {displayedStores.map((store) => (
                <StoreListingCard
                  key={store.id}
                  store={store}
                  categoryTitle={categoryTitle}
                  onOpen={(selectedStore, storeId) =>
                    navigate(`/store/${encodeURIComponent(storeId)}`, {
                      state: { store: selectedStore },
                    })
                  }
                />
              ))}
            </div>
              </>
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default CategoryList;
