import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import eventsBannerImg from "../../Assets/events banner.jpg";
import "./ExploreEventsCircleLayout.css";

const EXCLUDED_CATEGORY_TOKENS = new Set(["stores", "store", "play", "activity"]);

const ExploreEventsCircleLayout = ({
  categories = [],
  activeCategoryKey = "",
  onCategorySelect,
  title = "Explore Events",
  showHeading = true,
  headerAction,
  className = "",
}) => {
  const navigate = useNavigate();

  const list = useMemo(() => {
    const rawList = Array.isArray(categories) ? categories : [];
    const seen = new Set();

    return rawList.filter((item) => {
      const catName = String(item?.name || item?.kind || item?.label || "")
        .trim()
        .toLowerCase();
      if (!catName) return false;
      if (
        catName.includes("dining") ||
        catName.includes("restaurant") ||
        catName.includes("activities") ||
        EXCLUDED_CATEGORY_TOKENS.has(catName)
      ) {
        return false;
      }

      const key = String(item?.kind || catName).trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [categories]);

  const handleCardClick = (event, card) => {
    event.preventDefault();
    const kind = String(card.kind || card.title || card.name || "").trim().toLowerCase();
    if (onCategorySelect) {
      onCategorySelect(card, event);
      return;
    }

    const isCurrentlyActive =
      Boolean(kind) &&
      String(activeCategoryKey || "").trim().toLowerCase() === kind;
    const categoryRoute =
      card.customPath ||
      (kind === "all" || isCurrentlyActive
        ? "/events"
        : `/events?category=${encodeURIComponent(kind)}`);
    navigate(categoryRoute);
  };

  if (list.length === 0 && !headerAction) {
    return null;
  }

  const normalizedActive = String(activeCategoryKey || "").trim().toLowerCase();

  return (
    <section
      className={`ev-cat-section ${!showHeading ? "no-heading" : ""} ${className}`.trim()}
      aria-labelledby={showHeading ? "explore-events-heading" : undefined}
    >
      {showHeading && (
        <div className="ev-cat-header">
          <h2 className="ev-cat-title" id="explore-events-heading">
            {title === "Explore Events" ? (
              <>
                Explore <span className="ev-cat-title-accent">Events</span>
              </>
            ) : (
              title
            )}
          </h2>
          {headerAction && <div className="ev-cat-header-action">{headerAction}</div>}
        </div>
      )}

      {list.length > 0 && (
        <div className="ev-cat-scroll" role="region" aria-label="Event categories">
          <div className="ev-cat-list">
            {list.map((card, index) => {
              const label = card.name || card.label || card.kind || "Event";
              const key = String(card.kind || card.name || index);
              const isActive = Boolean(
                normalizedActive &&
                  (String(card.kind || "").trim().toLowerCase() === normalizedActive ||
                    String(card.name || "").trim().toLowerCase() === normalizedActive ||
                    String(card.label || "").trim().toLowerCase() === normalizedActive)
              );

              return (
                <button
                  key={key}
                  type="button"
                  className={`ev-cat-card ${isActive ? "is-active" : ""}`}
                  onClick={(event) => handleCardClick(event, card)}
                  aria-pressed={isActive}
                  title={`Explore ${label}`}
                >
                  <div className="ev-cat-thumb-wrap">
                    <img
                      src={card.image || eventsBannerImg}
                      alt={label}
                      className="ev-cat-thumb-img"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = eventsBannerImg;
                      }}
                    />
                  </div>
                  <span className="ev-cat-label">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

export default ExploreEventsCircleLayout;
