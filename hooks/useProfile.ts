import { getDatabase } from '@/lib/database';
import { events, REFRESH_EVENTS } from '@/lib/events';
import { Profile } from '@/types';
import { useEffect, useState } from 'react';

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();

    // Subscribe to refresh events
    const unsubscribe = events.on(REFRESH_EVENTS.PROFILE, loadProfile);
    return () => unsubscribe();
  }, []);

  const loadProfile = async () => {
    try {
      const db = await getDatabase();
      const result = await db.getFirstAsync<Profile>(
        'SELECT * FROM profile WHERE id = 1'
      );
      setProfile(result || null);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    try {
      const db = await getDatabase();

      const fields = Object.keys(updates)
        .map(key => `${key} = ?`)
        .join(', ');
      const values = Object.values(updates);

      await db.runAsync(
        `UPDATE profile SET ${fields} WHERE id = 1`,
        ...values
      );

      // Emit refresh events
      events.emit(REFRESH_EVENTS.PROFILE);
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  };

  return {
    profile,
    loading,
    updateProfile,
    refreshProfile: loadProfile,
  };
}