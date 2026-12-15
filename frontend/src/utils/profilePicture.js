export const resolveProfilePicture = (profile) => {
  if (typeof profile === 'string') return profile;
  return profile?.picture || profile?.photoURL || profile?.avatar || null;
};
