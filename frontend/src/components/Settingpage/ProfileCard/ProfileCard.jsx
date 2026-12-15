import './ProfileCard.css';
import { useSettings } from '../Context/Settingcontext';
import { FiUser, FiEdit2, FiCheck, FiX } from 'react-icons/fi';
import { useEffect, useRef, useState } from 'react';

export default function ProfileCard() {
  const { profile, updateProfile, profileLoading, profileError } = useSettings();
  const imageInputRef = useRef(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draftProfile, setDraftProfile] = useState(profile);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (!isEditing) setDraftProfile(profile);
  }, [isEditing, profile]);

  const startEditing = () => {
    setDraftProfile(profile);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraftProfile(profile);
    setIsEditing(false);
  };

  const saveProfile = async () => {
    setSaveError('');
    setIsSaving(true);
    try {
      await updateProfile({
        name: draftProfile.name,
        phone: draftProfile.phone,
        imageUrl: draftProfile.imageUrl,
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Unable to save the profile:', error);
      setSaveError(error.response?.data?.message || error.message || 'Unable to save your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const extension = file.name.split('.').pop()?.toLowerCase();
    const allowedTypes = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
    };
    const expectedType = allowedTypes[extension];

    if (!expectedType || (file.type && file.type !== expectedType)) {
      window.alert('Please choose a JPG, JPEG, or PNG image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      window.alert('Profile images must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftProfile((currentProfile) => ({ ...currentProfile, imageUrl: reader.result }));
      }
    };
    reader.onerror = () => {
      window.alert('Unable to read this image. Please try another file.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="sp-card sp-card-full">
      <div className="sp-section-head">
        <span className="sp-section-icon sp-icon-profile">
          <FiUser size={18} />
        </span>
        <h2 className="sp-section-title">1. Profile</h2>
      </div>

      <div className="sp-profile-body">
        <div
          className={`${profile.imageUrl || draftProfile.imageUrl ? '' : 'sp-avatar-placeholder'}${isEditing ? ' sp-avatar-upload' : ''}`}
          onClick={() => isEditing && imageInputRef.current?.click()}
          onKeyDown={(event) => {
            if (isEditing && (event.key === 'Enter' || event.key === ' ')) {
              event.preventDefault();
              imageInputRef.current?.click();
            }
          }}
          role={isEditing ? 'button' : undefined}
          tabIndex={isEditing ? 0 : undefined}
          aria-label={isEditing ? 'Change profile picture' : undefined}
        >
          {(isEditing ? draftProfile.imageUrl : profile.imageUrl)
            ? <img className="sp-avatar" src={isEditing ? draftProfile.imageUrl : profile.imageUrl} alt="Profile" />
            : (isEditing ? draftProfile.name : profile.name).charAt(0).toUpperCase()}
        </div>
        <input
          ref={imageInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          onChange={handleImageChange}
          disabled={!isEditing}
          hidden
        />

        <div className="sp-profile-info">
          {isEditing ? (
            <>
              <input
                className="sp-profile-edit-input sp-profile-name"
                aria-label="Profile name"
                value={draftProfile.name}
                onChange={(event) => setDraftProfile((current) => ({ ...current, name: event.target.value }))}
              />
              <input
                className="sp-profile-edit-input sp-profile-email"
                aria-label="Profile email"
                type="email"
                value={draftProfile.email}
                readOnly
              />
              <input
                className="sp-profile-edit-input sp-profile-phone"
                aria-label="Profile phone"
                type="tel"
                value={draftProfile.phone}
                onChange={(event) => setDraftProfile((current) => ({ ...current, phone: event.target.value }))}
              />
              <div className="sp-profile-edit-actions">
                <button className="sp-edit-btn" onClick={saveProfile} disabled={isSaving}>
                  <FiCheck size={12} />
                  {isSaving ? 'Saving…' : 'Save'}
                </button>
                <button className="sp-edit-btn sp-cancel-edit-btn" onClick={cancelEditing} disabled={isSaving}>
                  <FiX size={12} />
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="sp-profile-name">{profile.name}</p>
              <p className="sp-profile-email">{profile.email}</p>
              <p className="sp-profile-phone">{profile.phone}</p>
              <button className="sp-edit-btn" onClick={startEditing}>
                <FiEdit2 size={12} />
                Edit Profile
              </button>
            </>
          )}
          {profileLoading && <p className="sp-profile-status">Loading profile…</p>}
          {(profileError || saveError) && (
            <p className="sp-profile-error" role="alert">{saveError || profileError}</p>
          )}
        </div>
      </div>
    </div>
  );
}
