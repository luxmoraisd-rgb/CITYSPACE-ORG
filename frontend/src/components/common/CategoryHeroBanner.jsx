import React, { useState, useEffect } from 'react';
import CommonHeroBanner from './CommonHeroBanner';
import { getCategoryBanner, CATEGORY_HERO_CONFIG } from '../../api/bannerApi';

export default function CategoryHeroBanner({
  category = 'home',
  title: propTitle,
  description: propDescription,
  image: propImage,
  ctaText: propCtaText,
  onCtaClick,
  tagline = 'DISCOVER • BOOK • EXPERIENCE',
  titleVariant = 'default',
}) {
  const normalizedKey = String(category || 'home').toLowerCase().replace(/^\//, '');
  const config = CATEGORY_HERO_CONFIG[normalizedKey] || CATEGORY_HERO_CONFIG.home;

  const [banner, setBanner] = useState({
    title: propTitle !== undefined ? propTitle : config.fallbackTitle,
    description: propDescription !== undefined ? propDescription : config.fallbackDescription,
    image: propImage || config.fallbackImage,
    ctaText: propCtaText !== undefined ? propCtaText : null,
    targetSection: config.targetSection,
  });

  useEffect(() => {
    let active = true;

    getCategoryBanner(normalizedKey).then((data) => {
      if (active && data) {
        setBanner({
          title: propTitle !== undefined ? propTitle : (data.title || config.fallbackTitle),
          description: propDescription !== undefined ? propDescription : (data.description || config.fallbackDescription),
          image: propImage || data.image || config.fallbackImage,
          ctaText: propCtaText !== undefined ? propCtaText : null,
          targetSection: data.targetSection || config.targetSection,
        });
      }
    });

    return () => {
      active = false;
    };
  }, [normalizedKey, propTitle, propDescription, propImage, propCtaText]);

  const handleCta = () => {
    if (typeof onCtaClick === 'function') {
      onCtaClick();
      return;
    }
    if (banner.targetSection) {
      const target = document.querySelector(banner.targetSection);
      target?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <CommonHeroBanner
      title={banner.title}
      description={banner.description}
      image={banner.image}
      ctaText={banner.ctaText}
      onCtaClick={handleCta}
      tagline={tagline}
      titleVariant={titleVariant}
    />
  );
}
