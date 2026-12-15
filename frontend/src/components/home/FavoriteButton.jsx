import { useEffect, useState } from "react";
import { FiHeart } from "react-icons/fi";
import { isFavorite, toggleBackendFavorite, getEventId } from "../../utils/favorites";
import "./FavoriteButton.css";

const FavoriteButton = ({ item, className = "" }) => {
  const [favorite, setFavorite] = useState(() => isFavorite(item));
  const [isUpdating, setIsUpdating] = useState(false);
  const targetId = getEventId(item);

  useEffect(() => {
    const syncFavorites = () => {
      setFavorite(isFavorite(item));
    };

    syncFavorites();

    window.addEventListener("favorites-change", syncFavorites);
    window.addEventListener("storage", syncFavorites);
    return () => {
      window.removeEventListener("favorites-change", syncFavorites);
      window.removeEventListener("storage", syncFavorites);
    };
  }, [targetId, item]);

  const handleClick = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (isUpdating) return;

    setIsUpdating(true);
    try {
      const added = await toggleBackendFavorite(item);
      setFavorite(added);
    } catch (error) {
      console.error("Could not update wishlist:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const itemTitle = item?.title || item?.name || "Experience";

  return (
    <button
      className={`favorite-button ${favorite ? "is-favorite" : ""} ${className}`.trim()}
      type="button"
      aria-label={favorite ? `Remove ${itemTitle} from favorites` : `Add ${itemTitle} to favorites`}
      aria-pressed={favorite}
      title={favorite ? "Remove from favorites" : "Add to favorites"}
      disabled={isUpdating}
      onClick={handleClick}
    >
      <FiHeart aria-hidden="true" />
    </button>
  );
};

export default FavoriteButton;
