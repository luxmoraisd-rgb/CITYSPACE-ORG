import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLocationContext } from '../home/LocationContext';
import {
  fetchStoreList,
  fetchStoresByCategory,
  fetchStoreCategories,
  fetchStoreProducts,
} from '../../api/storeApi';
import Footer from '../home/Footer';
import StoreListingCard from './StoreListingCard';
import './Store.css';

const SearchResults = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { selectedLocation, coordinates } = useLocationContext();

  const searchParams = new URLSearchParams(location.search);
  const query = (searchParams.get('q') || '').trim();

  const [stores, setStores] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadSearchData = async () => {
      setLoading(true);
      setError('');

      const hasCoords =
        Number.isFinite(coordinates?.latitude) && Number.isFinite(coordinates?.longitude);

      try {
        const [storeResult, catResult, prodResult] = await Promise.allSettled([
          fetchStoreList({
            location: selectedLocation || 'Chennai',
            latitude: hasCoords ? coordinates.latitude : undefined,
            longitude: hasCoords ? coordinates.longitude : undefined,
            radius: 10,
          }),
          fetchStoreCategories(
            hasCoords
              ? { latitude: coordinates.latitude, longitude: coordinates.longitude, radius: 10 }
              : {}
          ),
          fetchStoreProducts(),
        ]);

        if (!active) return;

        let loadedStores = storeResult.status === 'fulfilled' ? storeResult.value : [];
        if (loadedStores.length === 0) {
          try {
            loadedStores = await fetchStoresByCategory('Stores');
          } catch {
            // Leave empty if backend unavailable
          }
        }

        if (storeResult.status === 'rejected' && loadedStores.length === 0) {
          setError('Unable to load store search results from the server.');
        }

        setStores(loadedStores);
        setCategories(catResult.status === 'fulfilled' ? catResult.value : []);
        setProducts(prodResult.status === 'fulfilled' ? prodResult.value : []);
      } catch {
        if (active) {
          setStores([]);
          setCategories([]);
          setProducts([]);
          setError('Unable to load store search results from the server.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSearchData();
    return () => {
      active = false;
    };
  }, [selectedLocation, coordinates?.latitude, coordinates?.longitude]);

  const lowerQuery = query.toLowerCase();

  const matchedStores = useMemo(() => {
    if (!lowerQuery) return stores;
    return stores.filter((s) =>
      [s.name, s.category, s.location, s.offer].some(
        (field) => field && String(field).toLowerCase().includes(lowerQuery)
      )
    );
  }, [stores, lowerQuery]);

  const matchedCategories = useMemo(() => {
    if (!lowerQuery) return categories;
    return categories.filter((c) => c.name?.toLowerCase().includes(lowerQuery));
  }, [categories, lowerQuery]);

  const matchedProducts = useMemo(() => {
    if (!lowerQuery) return [];
    return products.filter((p) =>
      [p.productName, p.brand, p.productDescription].some(
        (field) => field && String(field).toLowerCase().includes(lowerQuery)
      )
    );
  }, [products, lowerQuery]);

  return (
    <div className="store-page-root">
      <div className="store-page-container">
        <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 24 }}>
          {query ? `Search results for "${query}"` : 'Browse All Stores'}
        </h1>

        {loading ? (
          <p style={{ color: '#71717a' }}>Searching database...</p>
        ) : error ? (
          <p className="no-result">{error}</p>
        ) : matchedStores.length === 0 &&
          matchedCategories.length === 0 &&
          matchedProducts.length === 0 ? (
          <p style={{ color: '#71717a' }}>No matching stores, categories, or products found.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
            {matchedStores.length > 0 && (
              <section className="all-stores-section">
                <h2>Stores ({matchedStores.length})</h2>
                <div className="stores-grid">
                  {matchedStores.map((store) => (
                    <StoreListingCard
                      key={store.id}
                      store={store}
                      badge={store.offer}
                      onOpen={(selectedStore, storeId) =>
                        navigate(`/store/${encodeURIComponent(storeId)}`, {
                          state: { store: selectedStore },
                        })
                      }
                    />
                  ))}
                </div>
              </section>
            )}

            {matchedCategories.length > 0 && (
              <section className="store-categories-section">
                <h2>Categories ({matchedCategories.length})</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                  {matchedCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className="filter-btn"
                      onClick={() => navigate(`/store-category/${encodeURIComponent(cat.name)}`)}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {matchedProducts.length > 0 && (
              <section className="all-stores-section">
                <h2>Products ({matchedProducts.length})</h2>
                <div className="stores-grid">
                  {matchedProducts.map((product) => (
                    <StoreListingCard
                      key={product.productId || product.productName}
                      product={product}
                      onOpen={() => navigate('/stores')}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default SearchResults;
