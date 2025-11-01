// components/FriendsInterface.tsx
import React from 'react';
import type { Friend } from '../types';
import { useTheme } from '../contexts/ThemeContext';

// Yeni oluşturulan tema bileşenlerini import et
import FriendsInterfaceRedSparrow from './FriendsInterfaceRedSparrow';
import FriendsInterfaceOceanicDepths from './FriendsInterfaceOceanicDepths';
import FriendsInterfaceEmeraldForest from './FriendsInterfaceEmeraldForest';
import FriendsInterfaceRoyalAmethyst from './FriendsInterfaceRoyalAmethyst';
import FriendsInterfaceClassicIndigo from './FriendsInterfaceClassicIndigo';

// Tüm tema bileşenlerinin kullanacağı ortak prop arayüzü
interface FriendsInterfaceProps {
    onServerAction: () => void;
    agora: any;
    onStartDm: (friend: Friend) => void;
}

const FriendsInterface: React.FC<FriendsInterfaceProps> = (props) => {
  const { theme } = useTheme();

  // Mevcut temaya göre doğru bileşeni seç ve render et
  switch (theme.name) {
    case 'red-sparrow':
      return <FriendsInterfaceRedSparrow {...props} />;
    case 'oceanic-depths':
      return <FriendsInterfaceOceanicDepths {...props} />;
    case 'emerald-forest':
      return <FriendsInterfaceEmeraldForest {...props} />;
    case 'royal-amethyst':
      return <FriendsInterfaceRoyalAmethyst {...props} />;
    case 'classic-indigo':
      return <FriendsInterfaceClassicIndigo {...props} />;
    default:
      // Varsayılan olarak bir tema göster
      return <FriendsInterfaceClassicIndigo {...props} />;
  }
};

export default FriendsInterface;
