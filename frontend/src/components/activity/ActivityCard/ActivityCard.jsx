import { useLocation, useNavigate } from "react-router-dom";
import Eventscard from "../../events/Eventscard";
import activitiesBannerImg from "../../../Assets/activities banner.jpg";

export default function ActivityCard({ activity }) {
  const navigate = useNavigate();
  const currentLocation = useLocation();
  const {
    id,
    title,
    venue,
    location,
    rating,
    price,
    priceLabel,
    image,
    category,
    badge,
    timings,
    distance,
  } = activity;

  const route = id ? `/activities/detail/${id}` : "/activities";
  const displayPrice = priceLabel || (Number(price) > 0 ? `₹${price} onwards` : "Free Entry");
  const displayLocation = venue || location || "Chennai";
  const returnTo = `${currentLocation.pathname}${currentLocation.search}${currentLocation.hash}`;
  const openActivity = () => {
    if (id) navigate(route, { state: { activity, returnTo, returnScrollY: window.scrollY } });
  };
  const favoriteItem = {
    id: `experience:${id}`,
    eventId: id,
    title,
    category: category || "Activity",
    location: displayLocation,
    image,
    price: displayPrice,
    rating: Number(rating || 0).toFixed(1),
    route,
    state: { activity },
  };

  return (
    <Eventscard
      id={id}
      title={title}
      location={`${displayLocation}${distance ? ` • ${distance} km` : ""}`}
      date={timings || "Open Today • Instant Confirmation"}
      price={displayPrice}
      image={image}
      fallbackImage={activitiesBannerImg}
      category={category || "Activity"}
      badge={badge}
      rating={rating}
      type="activity"
      actionText="Book Activity"
      targetRoute={route}
      priceLabel="STARTING FROM"
      favoriteItem={favoriteItem}
      onCardClick={openActivity}
      onActionClick={openActivity}
    />
  );
}
