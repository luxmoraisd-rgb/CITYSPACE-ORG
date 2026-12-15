import { useEffect, useMemo, useState } from "react";
import { useLocationContext } from "../home/LocationContext";
import { fetchDiningData } from "../../api/diningApi";
import banner1 from "../../Assets/banner1.jpg";
import banner2 from "../../Assets/banner2.jpg";
import banner3 from "../../Assets/banner3.jpg";
import "./DiningHeroSlider.css";

const DINING_BANNER_IMAGE = "/images/dining-hero/hero-bg.jpg";
const FALLBACK_SLIDES = [
  {
    id: "dining-candlelight",
    subTitle: "CITYSPACE DINING",
    title: "A PERFECT EVENING",
    description: "Settle in for a cozy, candlelit dining experience.",
    image: banner1,
    imageAlt: "Candlelit dining table",
  },
  {
    id: "dining-room",
    subTitle: "CITYSPACE DINING",
    title: "SAVOR THE MOMENT",
    description: "Discover a welcoming table set for memorable meals.",
    image: banner2,
    imageAlt: "Elegant restaurant dining room",
  },
  {
    id: "dining-elegant-table",
    subTitle: "CITYSPACE DINING",
    title: "DINING IN STYLE",
    description: "Make every meal special in an elegant setting.",
    image: banner3,
    imageAlt: "Elegant table set for dinner",
  },
];

const toImageList = (images) => {
  if (Array.isArray(images)) return images.filter(Boolean);
  if (typeof images === "string") return images.split(/\s+/).filter(Boolean);
  return [];
};

const getItemImages = (item) => {
  const images = toImageList(item.images);
  return images.length > 0 ? images : toImageList(item.eventImages);
};

const buildSlides = (banners = [], items = []) => {
  const validBanners = Array.isArray(banners) ? banners.filter(Boolean) : [];
  const validItems = Array.isArray(items)
    ? items.filter(
        (item) =>
          item &&
          (item.name || item.eventName) &&
          (item.image || getItemImages(item).length > 0)
      )
    : [];
  let dataSlides = [];

  if (validItems.length > 0) {
    dataSlides = validItems.slice(0, 3).map((item, index) => {
      const images = getItemImages(item);
      const image = images[0] || item.image || validBanners[index]?.image || validBanners[index] || "";
      return {
        id: item.id || item.eventId || `${item.name || item.eventName}-${index}`,
        subTitle: [item.category, item.location].filter(Boolean).join(" • ") || "FEATURED DINING",
        title: item.name || item.eventName,
        description:
          item.description ||
          item.eventDescription ||
          "Discover a memorable meal, made fresh and served with care.",
        image,
        imageAlt: item.name || item.eventName,
      };
    });
  } else {
    dataSlides = validBanners.slice(0, 3).map((banner, index) => {
      const image = typeof banner === "string" ? banner : banner.image || banner.imageUrl || "";
      return {
        id: typeof banner === "object" ? banner.id || image : image,
        subTitle: typeof banner === "object" ? banner.subtitle || "FEATURED DINING" : "FEATURED DINING",
        title: typeof banner === "object" ? banner.title || "DISCOVER GREAT FOOD" : "DISCOVER GREAT FOOD",
        description:
          typeof banner === "object" && banner.description
            ? banner.description
            : "Find a dining experience to enjoy with friends and family.",
        image,
        imageAlt: typeof banner === "object" ? banner.title || `Dining choice ${index + 1}` : `Dining choice ${index + 1}`,
      };
    }).filter((slide) => slide.image);
  }

  const slides = dataSlides.slice(0, 3);
  for (const fallback of FALLBACK_SLIDES) {
    if (slides.length === 3) break;
    if (!slides.some((slide) => slide.image === fallback.image)) slides.push(fallback);
  }
  return slides;
};

const DiningHeroSlider = ({ banners, items }) => {
  const hasParentData = banners !== undefined || items !== undefined;
  const { selectedLocation, coordinates } = useLocationContext();
  const [fetchedBanners, setFetchedBanners] = useState([]);
  const [fetchedItems, setFetchedItems] = useState([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (hasParentData) return undefined;
    let active = true;

    const loadSlides = async () => {
      try {
        const data = await fetchDiningData({
          location: selectedLocation,
          latitude: coordinates?.latitude,
          longitude: coordinates?.longitude,
        });
        if (!active || !data) return;
        setFetchedBanners(Array.isArray(data.banners) ? data.banners : []);
        const mappedItems = (Array.isArray(data.items) ? data.items : []).map((item) => ({
          ...item,
          id: item.eventId || item.id,
          name: item.eventName || item.name,
          category: item.category || item.categoryName,
          location: item.eventLocation || item.location,
          images: toImageList(item.eventImages),
        }));
        setFetchedItems(mappedItems);
      } catch {
        if (active) {
          setFetchedBanners([]);
          setFetchedItems([]);
        }
      }
    };

    loadSlides();
    return () => {
      active = false;
    };
  }, [hasParentData, selectedLocation, coordinates?.latitude, coordinates?.longitude]);

  const slides = useMemo(() => {
    const sourceBanners = hasParentData ? banners : fetchedBanners;
    const sourceItems = hasParentData ? items : fetchedItems;
    const dataSlides = buildSlides(sourceBanners, sourceItems);
    return dataSlides.length > 0 ? dataSlides : [FALLBACK_SLIDE];
  }, [hasParentData, banners, items, fetchedBanners, fetchedItems]);

  useEffect(() => {
    setCurrent(0);
  }, [slides.length]);

  return (
    <section className="dining-hero-container" aria-label="Featured dining">
      <div className="dining-hero-slides-wrapper">
        {slides.map((slide, index) => {
          const isActive = index === current;
          return (
            <article
              key={slide.id}
              className={`dining-hero-slide${isActive ? " active" : ""}`}
              aria-hidden={!isActive}
            >
              <img
                src={DINING_BANNER_IMAGE}
                alt=""
                className="dining-full-bg-image"
                aria-hidden="true"
              />
              <div className="dining-hero-overlay" />
              <div className="dining-hero-content-inner">
                <div className="dining-hero-text-col">
                  <p className="dining-hero-subtitle">{slide.subTitle}</p>
                  <h1 className="dining-hero-title">{slide.title}</h1>
                  <p className="dining-hero-description">{slide.description}</p>
                  {isActive && (
                    <div className="dining-hero-thumbnails" aria-label="Featured dining choices">
                      {slides.map((thumbnail, thumbnailIndex) => (
                        <button
                          key={thumbnail.id}
                          type="button"
                          className={`dining-hero-thumbnail${thumbnailIndex === current ? " active" : ""}`}
                          onClick={() => setCurrent(thumbnailIndex)}
                          aria-label={`Show ${thumbnail.title}`}
                          aria-pressed={thumbnailIndex === current}
                        >
                          <img src={thumbnail.image} alt="" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="dining-hero-image-col">
                  {slide.image && (
                    <img
                      className="dining-hero-food-image"
                      src={slide.image}
                      alt={slide.imageAlt}
                    />
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default DiningHeroSlider;
