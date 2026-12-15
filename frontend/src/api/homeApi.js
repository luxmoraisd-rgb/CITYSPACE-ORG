import axiosInstance from './axios';

const getOptionalUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem('cityspace_user') || 'null');
    return user?.userId || user?.user?.userId || undefined;
  } catch {
    return undefined;
  }
};

// Fetch home aggregated data from backend HomeController (/api/user/home)
export const fetchHomeData = async (
  locationOrOptions = 'Chennai',
  latitudeArg,
  longitudeArg,
  userIdArg,
  radiusArg = 10
) => {
  const options =
    typeof locationOrOptions === 'object' && locationOrOptions !== null
      ? locationOrOptions
      : {
          location: locationOrOptions,
          latitude: latitudeArg,
          longitude: longitudeArg,
          userId: userIdArg,
          radius: radiusArg,
        };

  const {
    location = 'Chennai',
    latitude,
    longitude,
    userId = getOptionalUserId(),
    radius = 10,
  } = options;

  const params = {};
  if (userId) params.userId = userId;
  if (latitude != null && longitude != null) {
    params.latitude = latitude;
    params.longitude = longitude;
    params.radius = radius;
  } else if (location && String(location).trim()) {
    params.location = String(location).trim();
  } else {
    params.location = 'Chennai';
  }

  const res = await axiosInstance.get('/user/home', { params });
  return res.data;
};

export default {
  fetchHomeData,
};
