// ─────────────────────────────────────────────────────────────
// useProfileImage — a hunter's profile image (made from their in-game Profile
// screen). Works for any hunter, so the public profile page can use it too.
// Only the time it was saved is kept (profiles.profile_image_at); the address
// comes from the user id. See lib/profileImage.ts.
// ─────────────────────────────────────────────────────────────
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import {
  deleteProfileImages,
  isProfileIcon,
  profileCardUrl,
  profileIconUrl,
  uploadProfileImages,
  type CardBox,
  type IconPos,
} from '../lib/profileImage';

const KEY = 'profile-image';

export function useProfileImage(userId: string | undefined) {
  const { data, isLoading, isError } = useQuery({
    queryKey: [KEY, userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      // Read on its own so the profile still loads if this column isn't there yet
      const { data, error } = await supabase.from('profiles').select('profile_image_at').eq('id', userId!).maybeSingle();
      if (error) throw error;
      return { exists: Boolean(data), updatedAt: (data?.profile_image_at as string | null) ?? null };
    },
    retry: 1,
    staleTime: 1000 * 60 * 5,
  });

  const updatedAt = data?.updatedAt;
  return {
    /** False when there is no hunter with this ID */
    exists: data?.exists ?? false,
    cardUrl: userId && updatedAt ? profileCardUrl(userId, updatedAt) : null,
    iconUrl: userId && updatedAt ? profileIconUrl(userId, updatedAt) : null,
    isLoading,
    isError,
  };
}

/** Save or remove the signed-in hunter's own image. Both also update their avatar. */
export function useSaveProfileImage() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const store = async (updatedAt: string | null, avatarUrl: string | null | undefined) => {
    if (!user) throw new Error('Sign in to save a profile image.');
    const updates = { profile_image_at: updatedAt, ...(avatarUrl === undefined ? {} : { avatar_url: avatarUrl }) };
    const { error } = await supabase.from('profiles').update(updates).eq('id', user.id);
    if (error) throw new Error(`Your profile couldn’t be updated (${error.message}).`);
    const { profile, setProfile } = useAuthStore.getState();
    if (profile && avatarUrl !== undefined) setProfile({ ...profile, avatar_url: avatarUrl });
    qc.setQueryData([KEY, user.id], { exists: true, updatedAt });
  };

  const save = async (bmp: ImageBitmap, box: CardBox, icon: IconPos) => {
    if (!user) throw new Error('Sign in to save a profile image.');
    await uploadProfileImages(user.id, bmp, box, icon);
    const now = new Date().toISOString();
    await store(now, profileIconUrl(user.id, now));
  };

  const remove = async () => {
    if (!user) throw new Error('Sign in to change your profile image.');
    await deleteProfileImages(user.id);
    // Go back to the Google photo if there is one; leave an avatar they chose themselves alone
    const current = useAuthStore.getState().profile?.avatar_url;
    const google = (user.user_metadata?.avatar_url as string | undefined) ?? null;
    await store(null, isProfileIcon(current, user.id) ? google : undefined);
  };

  return { save, remove };
}
