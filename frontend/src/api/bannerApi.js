import axiosInstance from './axios';
import homeBannerImg from '../Assets/home banner.jpg';
import eventsBannerImg from '../Assets/events banner.jpg';
import storesBannerImg from '../Assets/stores banner.jpg';
import activitiesBannerImg from '../Assets/activities banner.jpg';
import playBannerImg from '../Assets/play banner.jpg';
import diningFallbackBanner from '../Assets/banner1.jpg';

export const CATEGORY_HERO_CONFIG = {
  home: {
    tagline: 'DISCOVER • BOOK • EXPERIENCE',
    fallbackTitle: 'Discover CitySpace Experiences',
    fallbackDescription: 'Find experiences, places, and things to do in your city.',
    fallbackImage: homeBannerImg,
    ctaText: null,
    targetSection: '.recommended',
  },
  dining: {
    tagline: 'DISCOVER • BOOK • EXPERIENCE',
    fallbackTitle: 'Gourmet Dining Experiences',
    fallbackDescription: 'Reserve top rooftop lounges and exclusive chef tables.',
    fallbackImage: diningFallbackBanner,
    ctaText: null,
    targetSection: '.dining-page-container',
  },
  events: {
    tagline: 'DISCOVER • BOOK • EXPERIENCE',
    fallbackTitle: 'CitySpace Weekend Revelry',
    fallbackDescription: 'Explore handpicked live gigs, dining & thrilling adventures.',
    fallbackImage: eventsBannerImg,
    ctaText: null,
    targetSection: '.events-container',
  },
  stores: {
    tagline: 'DISCOVER • BOOK • EXPERIENCE',
    fallbackTitle: 'Premier Flagship Stores & Boutiques',
    fallbackDescription: 'Explore exclusive brand outlets, lifestyle collections & special festive deals.',
    fallbackImage: storesBannerImg,
    ctaText: null,
    targetSection: '.all-stores-section',
  },
  activities: {
    tagline: 'DISCOVER • BOOK • EXPERIENCE',
    fallbackTitle: 'Thrilling Adventures & Unique Workshops',
    fallbackDescription: 'Curated pottery, go-karting, escape rooms, theme parks and outdoor quests.',
    fallbackImage: activitiesBannerImg,
    ctaText: null,
    targetSection: '#all-activities-section',
  },
  play: {
    tagline: 'DISCOVER • BOOK • EXPERIENCE',
    fallbackTitle: 'Book Sports Courts Instantly',
    fallbackDescription: 'Badminton, Cricket turf, Football and Tennis arenas near you.',
    fallbackImage: playBannerImg,
    ctaText: null,
    targetSection: '.venues-section-container',
  },
};

let cachedBanners = null;
let bannerFetchPromise = null;

export const fetchAllBanners = async () => {
  if (cachedBanners && cachedBanners.length > 0) return cachedBanners;
  if (bannerFetchPromise) return bannerFetchPromise;

  bannerFetchPromise = axiosInstance
    .get('/banners')
    .then((res) => {
      const data = Array.isArray(res.data) ? res.data : [];
      cachedBanners = data;
      return data;
    })
    .catch(() => {
      return [];
    })
    .finally(() => {
      bannerFetchPromise = null;
    });

  return bannerFetchPromise;
};

export const getCategoryBanner = async (categoryKey) => {
  const normalizedKey = String(categoryKey || 'home').toLowerCase().replace(/^\//, '');
  const config = CATEGORY_HERO_CONFIG[normalizedKey] || CATEGORY_HERO_CONFIG.home;

  try {
    const banners = await fetchAllBanners();
    const match = banners.find(
      (b) =>
        b &&
        b.active !== false &&
        (b.link === `/${normalizedKey}` ||
          (normalizedKey === 'stores' && b.link === '/store') ||
          (normalizedKey === 'events' && b.link === '/event') ||
          (normalizedKey === 'home' && (b.link === '/' || b.link === '/home')))
    );

    if (match) {
      return {
        id: match.id,
        tagline: config.tagline,
        title: match.title || config.fallbackTitle,
        description: match.description || config.fallbackDescription,
        image: match.imageUrl || config.fallbackImage,
        ctaText: config.ctaText,
        targetSection: config.targetSection,
      };
    }
  } catch {
    // Return config fallback on error
  }

  return {
    tagline: config.tagline,
    title: config.fallbackTitle,
    description: config.fallbackDescription,
    image: config.fallbackImage,
    ctaText: config.ctaText,
    targetSection: config.targetSection,
  };
};
