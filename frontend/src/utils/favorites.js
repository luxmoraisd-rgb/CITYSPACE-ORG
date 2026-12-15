import axiosInstance from '../api/axios';

const FAVORITES_KEY = 'cityspace_favorites';
const REMOVED_KEY = 'cityspace_removed_favorites';
const AUTH_KEY = 'cityspace_user';

export const getRemovedFavoriteIds = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(REMOVED_KEY) || '[]');
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
};

export const markRemovedFavoriteId = (id) => {
  if (!id) return;
  const cleanId = String(id).trim();
  const set = getRemovedFavoriteIds();
  set.add(cleanId);
  try {
    localStorage.setItem(REMOVED_KEY, JSON.stringify(Array.from(set)));
  } catch (err) {
    console.warn('Could not mark removed favorite:', err);
  }
};

export const unmarkRemovedFavoriteId = (id) => {
  if (!id) return;
  const cleanId = String(id).trim();
  const set = getRemovedFavoriteIds();
  if (set.has(cleanId)) {
    set.delete(cleanId);
    try {
      localStorage.setItem(REMOVED_KEY, JSON.stringify(Array.from(set)));
    } catch (err) {
      console.warn('Could not unmark removed favorite:', err);
    }
  }
};

export const getFavorites = () => {
  try {
    const value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    if (!Array.isArray(value)) return [];
    const removed = getRemovedFavoriteIds();
    return value.filter((item) => {
      const eid = getEventId(item);
      return Boolean(eid) && !removed.has(eid);
    });
  } catch {
    return [];
  }
};

export const setFavorites = (favorites) => {
  if (!Array.isArray(favorites)) return;
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch (err) {
    console.warn('Could not save favorites to localStorage:', err);
  }
  window.dispatchEvent(new Event('favorites-change'));
};

export const getWishlistUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    if (!user) return null;
    const resolved =
      user.userId ||
      user.id ||
      (user.authId != null ? String(user.authId) : '') ||
      user.user?.userId ||
      user.user?.id ||
      (user.user?.authId != null ? String(user.user.authId) : '') ||
      user.email ||
      user.user?.email ||
      '';
    return resolved ? String(resolved).trim() : null;
  } catch {
    return null;
  }
};

export const getEventId = (item) => {
  if (!item) return '';
  if (typeof item === 'string' || typeof item === 'number') {
    return String(item)
      .replace(/^experience:/, '')
      .replace(/^event:/, '')
      .replace(/^store:/, '')
      .replace(/^venue:/, '')
      .trim();
  }
  const id =
    item.eventId ||
    item.event?.eventId ||
    item.id ||
    item.venueId ||
    item.activityId ||
    item.storeId ||
    item._id ||
    '';
  return String(id)
    .replace(/^experience:/, '')
    .replace(/^event:/, '')
    .replace(/^store:/, '')
    .replace(/^venue:/, '')
    .trim();
};

export const toFavorite = (item) => {
  const eventId = getEventId(item);
  const title =
    item.title ||
    item.name ||
    item.eventName ||
    item.event_name ||
    item.venueName ||
    item.storeName ||
    '';
  const category =
    item.category ||
    item.categoryName ||
    item.category_name ||
    item.sport ||
    item.sportName ||
    '';
  const rawImage =
    item.image ||
    (Array.isArray(item.eventImages) ? item.eventImages[0] : item.eventImages) ||
    item.imageUrl ||
    item.image_url ||
    item.banner ||
    item.poster ||
    '';
  const image = typeof rawImage === 'string' ? rawImage : '';
  const location =
    item.location ||
    item.eventLocation ||
    item.event_location ||
    item.venue ||
    item.city ||
    '';
  const price = item.price != null ? item.price : '';
  const rating = item.rating != null ? item.rating : '';

  return {
    ...item,
    id: `experience:${eventId}`,
    eventId,
    title: title || 'Experience',
    category,
    image,
    location,
    price,
    rating,
    route: item.route || (eventId ? `/activities/detail/${eventId}` : '/home'),
  };
};

export const isFavorite = (item) => {
  const eventId = getEventId(item);
  if (!eventId) return false;
  const removed = getRemovedFavoriteIds();
  if (removed.has(eventId)) return false;
  return getFavorites().some((favorite) => getEventId(favorite) === eventId);
};

export const fetchBackendFavorites = async () => {
  const currentLocals = getFavorites();
  const removedIds = getRemovedFavoriteIds();

  // Filter out any locally cached items that were marked as removed
  const cleanLocals = currentLocals.filter((item) => {
    const id = getEventId(item);
    return id && !removedIds.has(id);
  });

  const userId = getWishlistUserId();
  if (!userId) {
    return cleanLocals;
  }

  try {
    const response = await axiosInstance.get('/user/wishlist/detail', {
      params: { userId },
    });

    if (Array.isArray(response.data)) {
      const backendFavorites = response.data.map(toFavorite);

      // SAFE UNION MERGE:
      // Start with all existing local favorites so refresh NEVER wipes out added cards!
      const map = new Map();
      for (const loc of cleanLocals) {
        const id = getEventId(loc);
        if (id && !removedIds.has(id)) {
          map.set(id, loc);
        }
      }

      // Merge backend items
      for (const bFav of backendFavorites) {
        const id = getEventId(bFav);
        if (!id || removedIds.has(id)) continue;

        const localMatch = map.get(id);
        if (localMatch) {
          map.set(id, {
            ...localMatch,
            ...bFav,
            title:
              bFav.title && bFav.title !== 'Experience' && bFav.title.trim() !== ''
                ? bFav.title
                : localMatch.title || bFav.title || 'Experience',
            image:
              bFav.image && bFav.image.trim() !== ''
                ? bFav.image
                : localMatch.image || '',
            location:
              bFav.location && bFav.location.trim() !== ''
                ? bFav.location
                : localMatch.location || '',
            category: bFav.category || localMatch.category || '',
            price: localMatch.price || bFav.price || '',
            rating: localMatch.rating || bFav.rating || '',
            route: localMatch.route || bFav.route || (id ? `/activities/detail/${id}` : '/home'),
            state: localMatch.state || bFav.state || null,
          });
        } else {
          // Backend has an item that wasn't in local storage
          map.set(id, {
            ...bFav,
            route: bFav.route || (id ? `/activities/detail/${id}` : '/home'),
          });
        }
      }

      const merged = Array.from(map.values());

      // Never wipe out local items if backend returned empty array
      if (merged.length > 0 || cleanLocals.length === 0) {
        setFavorites(merged);
      }

      // Sync local items to backend in background if backend was missing them
      for (const loc of cleanLocals) {
        const id = getEventId(loc);
        if (id && !backendFavorites.some((b) => getEventId(b) === id)) {
          axiosInstance
            .post('/user/add/wishlist', { userId, eventId: id })
            .catch(() => {});
        }
      }

      return merged.length > 0 ? merged : cleanLocals;
    }
  } catch (err) {
    console.warn('Backend wishlist fetch failed, preserving local favorites:', err);
  }

  return cleanLocals;
};

export const addBackendFavorite = async (item) => {
  const eventId = getEventId(item);
  if (!eventId) throw new Error('Event ID is required to add an item to the wishlist');

  // Unmark from removed tombstones
  unmarkRemovedFavoriteId(eventId);

  const formatted = toFavorite(item);
  const currentFavorites = getFavorites();
  const exists = currentFavorites.some((fav) => getEventId(fav) === eventId);

  if (!exists) {
    setFavorites([...currentFavorites, formatted]);
  } else {
    const updated = currentFavorites.map((fav) =>
      getEventId(fav) === eventId ? { ...fav, ...formatted } : fav
    );
    setFavorites(updated);
  }

  const userId = getWishlistUserId();
  if (userId) {
    try {
      await axiosInstance.post('/user/add/wishlist', {
        userId,
        eventId,
      });
    } catch (err) {
      console.warn('Backend wishlist sync failed, preserved locally:', err);
    }
  }

  return true;
};

export const removeBackendFavorite = async (itemOrId) => {
  const eventId = getEventId(itemOrId);
  if (!eventId) throw new Error('Event ID is required to remove an item from the wishlist');

  // Mark as removed in tombstone so future fetches don't re-add it
  markRemovedFavoriteId(eventId);

  // Optimistically remove from local storage immediately
  const filtered = getFavorites().filter((favorite) => getEventId(favorite) !== eventId);
  setFavorites(filtered);

  const userId = getWishlistUserId();
  if (userId) {
    try {
      await axiosInstance.delete('/user/delete/wishlist', {
        params: { userId, eventId },
      });
    } catch (err) {
      console.warn('Backend wishlist removal failed, removed locally:', err);
    }
  }

  return true;
};

export const toggleFavorite = (item) => {
  const exists = isFavorite(item);
  if (exists) {
    removeBackendFavorite(item);
    return false;
  }
  addBackendFavorite(item);
  return true;
};

export const toggleBackendFavorite = async (item) => {
  if (isFavorite(item)) {
    await removeBackendFavorite(item);
    return false;
  }
  await addBackendFavorite(item);
  return true;
};
