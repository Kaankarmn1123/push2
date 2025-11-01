// src/contexts/AuthContext.tsx
import React, { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { supabase, supabaseUrl, supabaseAnonKey } from '../services/supabaseClient';
import LoadingScreen from '../components/LoadingScreen';
import type { Profile } from '../types';

type AuthContextType = {
  session: any | null;
  user: any | null;
  profile: Profile | null;
  profileStatus: 'loading' | 'loaded' | 'missing';
  refetchProfile: () => void;
  updateStatus: (status: Profile['status']) => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({ 
    session: null, 
    user: null, 
    profile: null, 
    profileStatus: 'loading', 
    refetchProfile: () => {}, 
    updateStatus: async () => {} 
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<any | null>(null);
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileStatus, setProfileStatus] = useState<'loading' | 'loaded' | 'missing'>('loading');
  const [authLoading, setAuthLoading] = useState(true);

  const fetchProfile = useCallback(async (userToFetch: any) => {
    // Only set loading if there's no profile yet, to prevent full-screen reloads
    if (!profile) {
        setProfileStatus('loading');
    }
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userToFetch.id)
        .single();
      
      if (error && error.code !== 'PGRST116') { // PGRST116: no rows found
          throw error;
      }
      
      if (data) {
          setProfile(data as Profile);
          setProfileStatus('loaded');
      } else {
          setProfile(null);
          setProfileStatus('missing');
      }
    } catch (error) {
        console.error("Error fetching profile:", error);
        setProfile(null);
        setProfileStatus('missing');
    }
  }, [profile]); // Depend on profile to avoid setting loading state unnecessarily

  const updateStatus = useCallback(async (newStatus: Profile['status']) => {
    if (user) {
      await supabase.from('profiles').update({ status: newStatus }).eq('id', user.id);
      // State will be updated by the realtime subscription for consistency
    }
  }, [user]);
  
  useEffect(() => {
    const initializeSession = async () => {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        if (initialSession?.user) {
          await fetchProfile(initialSession.user);
        }
      } catch (e) {
        console.error("Error fetching initial session:", e);
      } finally {
        setAuthLoading(false);
      }
    };

    initializeSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        const newUser = newSession?.user ?? null;
        setUser(newUser);
        if (newUser) {
          fetchProfile(newUser);
          updateStatus('online');
        } else {
          setProfile(null);
          setProfileStatus('missing');
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchProfile, updateStatus]);

  // Realtime subscription for the user's own profile updates
  useEffect(() => {
    if (!user) return;

    const profileChannel = supabase
      .channel(`profile-${user.id}`)
      .on<Profile>(
        'postgres_changes',
        {
          event: '*', // Listen to INSERT and UPDATE
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          setProfile(payload.new as Profile);
          if(profileStatus !== 'loaded') setProfileStatus('loaded');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(profileChannel);
    };
  }, [user, profileStatus]);


  const refetchProfile = useCallback(() => {
    if(user){
      fetchProfile(user);
    }
  }, [user, fetchProfile]);

  // Handle browser tab visibility to set status
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (user && profile) {
        // Don't override manual statuses like 'dnd' or 'offline'
        if (profile.status === 'online' || profile.status === 'idle') {
          const newStatus = document.visibilityState === 'visible' ? 'online' : 'idle';
          updateStatus(newStatus);
        }
        
        // Always refetch profile when tab becomes visible to sync data
        if (document.visibilityState === 'visible') {
            refetchProfile();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user, profile, updateStatus, refetchProfile]);

  // Handle page close
  useEffect(() => {
    const handleBeforeUnload = () => {
        if (user && session) {
            // Use sendBeacon for reliable requests on page exit.
            const url = `${supabaseUrl}/rest/v1/profiles?id=eq.${user.id}`;
            const headers = {
                'apikey': supabaseAnonKey,
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
            };
            const body = JSON.stringify({ status: 'offline' });
            
            // sendBeacon requires a specific data type, Blob is reliable here.
            navigator.sendBeacon(url, new Blob([body], { type: 'application/json; charset=UTF-8' }));
        }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [user, session]);


  return (
    <AuthContext.Provider value={{ session, user, profile, profileStatus, refetchProfile, updateStatus }}>
      {authLoading ? <LoadingScreen /> : children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};