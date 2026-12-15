import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft, FiHeart, FiTrash2 } from "react-icons/fi";
import { getFavorites, fetchBackendFavorites, removeBackendFavorite } from "../../utils/favorites";
import "./FavoritesPage.css";

const FavoritesPage = () => {
  const navigate = useNavigate();
  const [favorites, setCurrentFavorites] = useState(getFavorites);

  useEffect(() => {
    const syncFavorites = () => setCurrentFavorites(getFavorites());
    window.addEventListener("favorites-change", syncFavorites);
    window.addEventListener("storage", syncFavorites);
    return () => {
      window.removeEventListener("favorites-change", syncFavorites);
      window.removeEventListener("storage", syncFavorites);
    };
  }, []);

  useEffect(() => {
    fetchBackendFavorites()
      .then((data) => {
        if (Array.isArray(data)) {
          setCurrentFavorites(data);
        }
      })
      .catch((error) => console.error("Could not sync wishlist:", error));
  }, []);

  const removeFavorite = async (event, id) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    try {
      await removeBackendFavorite({ id });
    } catch (error) {
      console.error("Could not remove wishlist item:", error);
    }
  };

  const handleItemClick = (favorite) => {
    if (favorite.route) {
      navigate(favorite.route, { state: favorite.state });
    } else if (favorite.eventId) {
      navigate(`/activities/detail/${favorite.eventId}`, { state: favorite.state });
    }
  };

  return (
    <main className="favorites-page">
      <div className="favorites-page-heading">
        <button
          className="favorites-back-button"
          type="button"
          aria-label="Go back"
          title="Go back"
          onClick={() => navigate(-1)}
        >
          <FiArrowLeft />
        </button>
        <div>
          <span className="favorites-page-label">My wishlist</span>
        </div>
      </div>

      {favorites.length === 0 ? (
        <section className="favorites-empty-page">
          <div className="favorites-empty-icon">
            <FiHeart />
          </div>
          <h2>No favorites yet</h2>
          <p>Save experiences you like and they will appear here.</p>
          <button type="button" onClick={() => navigate("/home")}>
            Explore experiences
          </button>
        </section>
      ) : (
        <section className="favorites-table-wrapper" aria-label="Saved experiences">
          <table className="favorites-table">
            <thead>
              <tr>
                <th>Experience</th>
                <th>Location</th>
                <th aria-label="Remove">Action</th>
              </tr>
            </thead>
            <tbody>
              {favorites.map((favorite) => (
                <tr key={favorite.id || favorite.eventId}>
                  <td>
                    <div
                      className="favorite-table-main"
                      onClick={() => handleItemClick(favorite)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleItemClick(favorite);
                        }
                      }}
                    >
                      <span className="favorite-table-image">
                        {favorite.image ? (
                          <img
                            src={favorite.image}
                            alt={favorite.title || ""}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : null}
                        <FiHeart className="favorite-table-fallback-heart" />
                      </span>
                      <span className="favorite-table-info">
                        <small>{favorite.category || "Experience"}</small>
                        <strong>{favorite.title}</strong>
                      </span>
                    </div>
                  </td>
                  <td>{favorite.location || "Not available"}</td>
                  <td>
                    <button
                      className="favorite-table-remove"
                      type="button"
                      aria-label={`Remove ${favorite.title} from favorites`}
                      title="Remove from favorites"
                      onClick={(e) => removeFavorite(e, favorite.id || favorite.eventId)}
                    >
                      <FiTrash2 />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
};

export default FavoritesPage;
