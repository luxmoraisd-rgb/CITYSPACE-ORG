import { useState, useEffect, useLayoutEffect } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import ActivityHeroSlider from '../ActivityHeroSlider/ActivityHeroSlider';
import CommonHeroBanner from '../../common/CommonHeroBanner';
import CategoryHeroBanner from '../../common/CategoryHeroBanner';
import ExploreActivities from '../ExploreActivities/ExploreActivities';
import AllActivities from '../AllActivities/AllActivities';
import { getAllActivities, getActivityCategories, filterByCategory } from '../../../api/activityApi';
import { useLocationContext } from '../../home/LocationContext';
import { extractCityName } from '../../../utils/location';
import activitiesBannerImg from '../../../Assets/activities banner.jpg';
import './ActivityPage.css';

export default function ActivityPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [categories, setCategories] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { selectedLocation, detectedLocation, coordinates } = useLocationContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category');
  const restoreScrollY = location.state?.restoreScrollY;

  const activeCity = extractCityName(selectedLocation || detectedLocation || 'Chennai', 'Chennai') || 'Chennai';

  useLayoutEffect(() => {
    if (typeof restoreScrollY === 'number') {
      window.scrollTo(0, restoreScrollY);
    }
  }, [loading, location.key, restoreScrollY]);

  // Fetch activities and categories directly from backend via Axios
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const locationOptions = {
      location: activeCity,
      latitude: coordinates?.latitude,
      longitude: coordinates?.longitude
    };

    const loadData = async () => {
      try {
        const [activityList, categoryList] = await Promise.all([
          activeCategory ? filterByCategory(activeCategory, locationOptions) : getAllActivities(locationOptions),
          getActivityCategories(coordinates?.latitude, coordinates?.longitude, 50, activeCity)
        ]);

        if (!cancelled) {
          const loadedActs = Array.isArray(activityList) ? activityList : [];
          setActivities(loadedActs);

          if (Array.isArray(categoryList) && categoryList.length > 0) {
            setCategories(categoryList);
          } else if (loadedActs.length > 0) {
            const derivedCategories = [
              ...new Set(loadedActs.map((activity) => activity.category).filter(Boolean)),
            ].map((name) => ({ name, emoji: '🎯' }));
            setCategories(derivedCategories);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load activities from backend:', err);
          setError('Unable to load activities at this time.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [activeCategory, activeCity, coordinates?.latitude, coordinates?.longitude]);

  const handleSelectCategory = (name) => {
    const isSame =
      activeCategory && name && activeCategory.toLowerCase() === name.toLowerCase();
    const nextCategory = isSame ? null : name;

    if (nextCategory) {
      setSearchParams({ category: nextCategory }, { replace: true });
      setTimeout(() => {
        document
          .getElementById('all-activities-section')
          ?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
      }, 100);
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const handleClearCategory = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="ap-wrapper">
      <CategoryHeroBanner category="activities" image={activitiesBannerImg} title="Activities" description="" tagline="" titleVariant="ball-roll" />

      {/* Content area */}
      <div className="ap-content">
        <ExploreActivities
          categories={categories}
          activeCategory={activeCategory}
          onSelect={handleSelectCategory}
        />

        <div className="ap-divider" />

        {error && (
          <div className="ap-error-banner" style={{ textAlign: 'center', padding: '1rem', color: '#ef4444' }}>
            {error}
          </div>
        )}

        <AllActivities
          activities={activities}
          activeCategory={activeCategory}
          onClear={handleClearCategory}
          onClearCategory={handleClearCategory}
          loading={loading}
        />
      </div>
    </div>
  );
}
