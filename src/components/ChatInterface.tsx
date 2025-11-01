// src/components/ChatInterface.tsx (Yönlendirici olarak güncellenmiş hali)
import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

// Yeni oluşturulan tema bileşenlerini import et
import ChatInterfaceRedSparrow from './ChatInterfaceRedSparrow';
import ChatInterfaceOceanicDepths from './ChatInterfaceOceanicDepths';
import ChatInterfaceEmeraldForest from './ChatInterfaceEmeraldForest';
import ChatInterfaceRoyalAmethyst from './ChatInterfaceRoyalAmethyst';
import ChatInterfaceClassicIndigo from './ChatInterfaceClassicIndigo';

const ChatInterface: React.FC = () => {
  const { theme } = useTheme();

  // Mevcut temaya göre doğru bileşeni seç ve render et
  switch (theme.name) {
    case 'red-sparrow':
      return <ChatInterfaceRedSparrow />;
    case 'oceanic-depths':
      return <ChatInterfaceOceanicDepths />;
    case 'emerald-forest':
      return <ChatInterfaceEmeraldForest />;
    case 'royal-amethyst':
      return <ChatInterfaceRoyalAmethyst />;
    case 'classic-indigo':
      return <ChatInterfaceClassicIndigo />;
    default:
      // Varsayılan olarak bir tema göster
      return <ChatInterfaceClassicIndigo />;
  }
};

export default ChatInterface;
