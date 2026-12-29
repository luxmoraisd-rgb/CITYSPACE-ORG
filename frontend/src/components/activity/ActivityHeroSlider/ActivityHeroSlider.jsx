import { useState, useEffect, useRef } from "react";
import "./ActivityHeroSlider.css";
import { fetchActivityBanners } from "../../../api/activityApi";
import fallbackBannerImage from "../../../Assets/activities banner.jpg";

const EMPTY_SLIDES = [];
const BRANDED_SLIDE = {
  id: "activity-cityspace-banner",
  subTitle: "CITYSPACE ACTIVITIES",
  titleLine1: "DISCOVER",
  titleLine2: "ACTIVITIES",
  titleLine3: "IN YOUR CITY",
  description: "Explore activities and experiences available near you.",
  bgImage: fallbackBannerImage,
};

export default function ActivityHeroSlider({ onSelectCategory, slides = EMPTY_SLIDES }) {
  const [fetchedSlides, setFetchedSlides] = useState([]);
  const hasPassedSlides = Array.isArray(slides) && slides.length > 0;
  const currentSlides = hasPassedSlides
    ? slides
    : fetchedSlides.length > 0
      ? fetchedSlides
      : [BRANDED_SLIDE];
  const [current, setCurrent] = useState(0);
  const videoRefs = useRef({});

  useEffect(() => {
    if (hasPassedSlides) return;
    let active = true;
    fetchActivityBanners()
      .then((data) => {
        if (active && Array.isArray(data)) {
          setFetchedSlides(data);
        }
      })
      .catch((err) => {
        console.error("Failed to load activity banners from backend:", err);
      });
    return () => {
      active = false;
    };
  }, [hasPassedSlides]);

  const slideCount = currentSlides.length;

  // Auto slide rotation every 5 seconds
  useEffect(() => {
    if (slideCount <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slideCount);
    }, 5000);

    return () => clearInterval(timer);
  }, [slideCount]);

  // Handle active video playback on slide change
  useEffect(() => {
    const activeVideo = videoRefs.current[current];
    if (activeVideo) {
      activeVideo.currentTime = 0;
      activeVideo.play().catch(() => {
        // Autoplay policy prevented playback, fallback smoothly
      });
    }
  }, [current]);

  const handleSlideClick = (category) => {
    if (onSelectCategory && category) {
      onSelectCategory(category);
    }
    const target =
      document.getElementById("all-activities-section") ||
      document.querySelector(".ea-container");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Helper to render words with staggered wave jump animation
  const renderWaveWords = (text, startDelay = 0) => {
    if (!text) return null;
    const words = String(text).trim().split(/\s+/);
    return words.map((word, wIdx) => {
      const delay = (startDelay + wIdx * 0.08).toFixed(2);
      return (
        <span
          key={`${word}-${wIdx}`}
          className="wave-word"
          style={{ animationDelay: `${delay}s` }}
        >
          {word}&nbsp;
        </span>
      );
    });
  };

  if (!currentSlides || currentSlides.length === 0) return null;

  return (
    <div
      className="activity-hero-container"
      role="region"
      aria-label="Activity Experiences Hero Banner"
    >
      <div className="activity-hero-slides-wrapper">
        {currentSlides.map((slide, index) => {
          const isActive = index === current;
          const line1Words = slide.titleLine1 ? slide.titleLine1.trim().split(/\s+/).length : 0;
          const line2Words = slide.titleLine2 ? slide.titleLine2.trim().split(/\s+/).length : 0;

          return (
            <div
              key={slide.id || index}
              className={`activity-hero-slide ${isActive ? "active" : ""}`}
              onClick={() => handleSlideClick(slide.category)}
            >
              {/* Full-bleed moving background image */}
              <img
                src={slide.bgImage || slide.cardImage || fallbackBannerImage}
                alt={slide.titleLine1 || "Activity Background"}
                className={`activity-full-bg-image ${slide.motionClass || "anim-moving-pan"}`}
                loading={index === 0 ? "eager" : "lazy"}
              />

              {/* Full-bleed background video if available */}
              {slide.videoUrl && (
                <video
                  ref={(el) => {
                    if (el) videoRefs.current[index] = el;
                  }}
                  src={slide.videoUrl}
                  className="activity-full-bg-video"
                  autoPlay
                  loop
                  muted
                  playsInline
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}

              <div className="activity-hero-overlay" />

              {/* Slide Content Inner (Full Width Flex Container) */}
              <div className="activity-hero-content-inner">
                {/* Flex Text Column */}
                <div className="activity-hero-text-col">
                  {slide.subTitle && (
                    <div className="activity-hero-subtitle-wrap">
                      <span className="activity-hero-subtitle">
                        {renderWaveWords(slide.subTitle, 0.04)}
                      </span>
                    </div>
                  )}

                  <h2 className="activity-hero-title">
                    <span className="title-row">
                      {renderWaveWords(slide.titleLine1, 0.12)}
                    </span>
                    <span className="title-row">
                      {renderWaveWords(slide.titleLine2, 0.12 + line1Words * 0.08)}
                    </span>
                    <span className="title-row highlight-row">
                      {renderWaveWords(slide.titleLine3, 0.12 + (line1Words + line2Words) * 0.08)}
                      {slide.hasSplash && (
                        <span
                          className="title-star wave-word"
                          style={{
                            animationDelay: `${(0.12 + (line1Words + line2Words + 1) * 0.08).toFixed(2)}s`,
                          }}
                        >
                          ✦
                        </span>
                      )}
                    </span>
                  </h2>

                  {slide.description && (
                    <p className="activity-hero-desc">
                      {renderWaveWords(slide.description, 0.35)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Slide Pagination Dots */}
      {slideCount > 1 && (
        <div className="activity-hero-dots">
          {currentSlides.map((_, dotIdx) => (
            <button
              key={dotIdx}
              type="button"
              className={`activity-hero-dot ${dotIdx === current ? "active" : ""}`}
              onClick={() => setCurrent(dotIdx)}
              aria-label={`Go to slide ${dotIdx + 1}`}
            >
              <span className="dot-progress" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
