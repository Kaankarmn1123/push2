// src/App.tsx
import React from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import Auth from './components/Auth';
import ChatInterface from './components/ChatInterface';
import CreateProfile from './components/CreateProfile';
import LoadingScreen from './components/LoadingScreen';

const AppContent = () => {
    const { session, profile, profileStatus, refetchProfile } = useAuth();

    // Only show the main loading screen on the very first load when we have no profile data at all.
    // This prevents the entire UI from unmounting during background profile refetches (e.g., on token refresh).
    if (profileStatus === 'loading' && !profile) {
        return <LoadingScreen />;
    }

    if (!session) {
        return <Auth />;
    }
    
    if (profileStatus === 'missing' || !profile) {
         return <CreateProfile onProfileCreated={refetchProfile} />;
    }
    
    // If we have a session and a profile, render the chat interface.
    // It will stay mounted during subsequent profile loads.
    return <ChatInterface />;
}


const ThemedApp = () => {
  const { theme } = useTheme();
  return (
    <div className={`h-screen w-screen ${theme.colors.bgPrimary}`}>
        <AppContent />
    </div>
  )
}

const App = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ThemedApp />
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;