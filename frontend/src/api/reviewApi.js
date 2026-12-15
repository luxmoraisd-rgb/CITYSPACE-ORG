import axiosInstance from './axios';

const AUTH_STORAGE_KEY = 'cityspace_user';
const ratingSummaryRequests = new Map();

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
};

export const hasExplicitStoredUserId = (user = getStoredUser()) =>
  Boolean(
    user &&
    (
      user.userId ||
      user.user?.userId ||
      user.id ||
      user.user?.id ||
      user.authId != null ||
      user.user?.authId != null ||
      user.profile?.userId ||
      user.profile?.id
    )
  );

export const getStoredUserId = (user = getStoredUser()) => {
  if (!user) return '3';
  return String(
    user.userId ||
    user.user?.userId ||
    user.id ||
    user.user?.id ||
    (user.authId != null ? user.authId : '') ||
    (user.user?.authId != null ? user.user.authId : '') ||
    user.profile?.userId ||
    user.profile?.id ||
    '3'
  );
};

export const getStoredUserName = (user = getStoredUser()) => {
  if (!user) return 'Customer';
  const candidates = [
    user.name,
    user.fullName,
    user.userName,
    user.username,
    user.givenName,
    user.given_name,
    user.displayName,
    user.user?.name,
    user.user?.fullName,
    user.user?.userName,
    user.profile?.name,
    user.profile?.fullName,
  ];
  const name = candidates.find((value) => typeof value === 'string' && value.trim());
  return name ? name.trim() : 'Customer';
};

let pendingProfileSync = null;

/**
 * Hydrate stored auth user with /auth/profile when name or userId is missing (e.g. OTP login).
 */
export const syncStoredUserProfile = async () => {
  const user = getStoredUser();
  const token = user?.token || user?.accessToken || user?.jwt;
  if (!token) return user;

  if (getStoredUserName(user) !== 'Customer' && hasExplicitStoredUserId(user)) {
    return user;
  }

  if (pendingProfileSync) {
    return pendingProfileSync;
  }

  pendingProfileSync = axiosInstance
    .get('/auth/profile', {
      headers: { Authorization: `Bearer ${token}` },
    })
    .then(({ data }) => {
      if (!data || typeof data !== 'object') return user;
      const resolvedId =
        data.userId ??
        data.id ??
        data.authId ??
        user.userId ??
        user.id ??
        user.authId;
      const mergedUser = {
        ...user,
        ...data,
        ...(resolvedId != null ? { userId: String(resolvedId), id: String(resolvedId) } : {}),
      };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(mergedUser));
      window.dispatchEvent(new Event('auth-change'));
      return mergedUser;
    })
    .catch(() => user)
    .finally(() => {
      pendingProfileSync = null;
    });

  return pendingProfileSync;
};

/**
 * Fetch reviews for any target entity (Stores, Dining, Activities, Play, Events)
 */
export const fetchReviews = async (id) => {
  if (!id) return [];
  try {
    const response = await axiosInstance.get(`/user/store/${encodeURIComponent(id)}/reviews`);
    return Array.isArray(response.data) ? response.data : [];
  } catch {
    try {
      const fallback = await axiosInstance.get(`/user/reviews/${encodeURIComponent(id)}`);
      return Array.isArray(fallback.data) ? fallback.data : [];
    } catch {
      return [];
    }
  }
};

/**
 * Submit a review and rating for any entity
 */
export const submitReview = async ({
  id,
  userId,
  userName,
  categoryName = 'General',
  rating,
  reviewComment,
}) => {
  const targetId = String(id || '').trim();
  const safeUserId = String(userId || '3').trim();
  const safeUserName = (userName && String(userName).trim()) || 'Customer';

  const payload = {
    id: targetId,
    Id: targetId,
    storeId: targetId,
    userId: safeUserId,
    userName: safeUserName,
    categoryName: categoryName || 'General',
    rating: Number(rating),
    reviewComment: reviewComment?.trim() || '',
  };

  try {
    const response = await axiosInstance.post('/user/store/review', payload);
    return response.data;
  } catch (err) {
    try {
      const fallback = await axiosInstance.post('/user/review', payload);
      return fallback.data;
    } catch {
      throw err;
    }
  }
};

/**
 * Update a review by reviewId
 */
export const updateReview = async (reviewId, { rating, reviewComment }) => {
  if (!reviewId) throw new Error('reviewId is required');
  const payload = {
    rating: Number(rating),
    reviewComment: reviewComment?.trim() || '',
  };
  try {
    const response = await axiosInstance.put(`/user/store/review/${encodeURIComponent(reviewId)}`, payload);
    return response.data;
  } catch (err) {
    try {
      const fallback = await axiosInstance.put(`/user/review/${encodeURIComponent(reviewId)}`, payload);
      return fallback.data;
    } catch {
      throw err;
    }
  }
};

/**
 * Delete a review by reviewId
 */
export const deleteReview = async (reviewId) => {
  if (!reviewId) return;
  try {
    await axiosInstance.delete(`/user/store/review/${encodeURIComponent(reviewId)}`);
  } catch (err) {
    try {
      await axiosInstance.delete(`/user/review/${encodeURIComponent(reviewId)}`);
    } catch {
      throw err;
    }
  }
};

/**
 * Compute rating summary & star breakdown from a reviews array
 */
export const computeRatingSummary = (reviews = []) => {
  const list = Array.isArray(reviews) ? reviews : [];
  const totalReviews = list.length;

  if (totalReviews === 0) {
    return {
      averageRating: 0.0,
      totalReviews: 0,
      fiveStarCount: 0,
      fourStarCount: 0,
      threeStarCount: 0,
      twoStarCount: 0,
      oneStarCount: 0,
      ratingBars: [
        { label: '5 ★', star: 5, stars: 5, count: 0, pct: 0 },
        { label: '4 ★', star: 4, stars: 4, count: 0, pct: 0 },
        { label: '3 ★', star: 3, stars: 3, count: 0, pct: 0 },
        { label: '2 ★', star: 2, stars: 2, count: 0, pct: 0 },
        { label: '1 ★', star: 1, stars: 1, count: 0, pct: 0 },
      ],
    };
  }

  let totalScore = 0;
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  for (const r of list) {
    const score = Number(r.rating || 0);
    totalScore += score;
    const rounded = Math.min(5, Math.max(1, Math.round(score)));
    counts[rounded] = (counts[rounded] || 0) + 1;
  }

  const averageRating = Math.round((totalScore / totalReviews) * 10) / 10;

  const ratingBars = [5, 4, 3, 2, 1].map((star) => {
    const count = counts[star] || 0;
    const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
    return {
      label: `${star} ★`,
      star,
      stars: star,
      count,
      pct,
    };
  });

  return {
    averageRating,
    totalReviews,
    fiveStarCount: counts[5],
    fourStarCount: counts[4],
    threeStarCount: counts[3],
    twoStarCount: counts[2],
    oneStarCount: counts[1],
    ratingBars,
  };
};

export const fetchRatingSummary = (id) => {
  const targetId = String(id || '').trim();
  if (!targetId) {
    return Promise.reject(new Error('An event ID is required to fetch its rating.'));
  }

  const existingRequest = ratingSummaryRequests.get(targetId);
  if (existingRequest) return existingRequest;

  const request = (async () => {
    let response;
    try {
      response = await axiosInstance.get(`/user/store/${encodeURIComponent(targetId)}/reviews`);
    } catch {
      response = await axiosInstance.get(`/user/reviews/${encodeURIComponent(targetId)}`);
    }

    if (!Array.isArray(response.data)) {
      throw new TypeError(`The review response for event ${targetId} was not a list.`);
    }

    return computeRatingSummary(response.data);
  })();

  ratingSummaryRequests.set(targetId, request);
  request.then(
    () => {
      if (ratingSummaryRequests.get(targetId) === request) ratingSummaryRequests.delete(targetId);
    },
    () => {
      if (ratingSummaryRequests.get(targetId) === request) ratingSummaryRequests.delete(targetId);
    },
  );
  return request;
};
