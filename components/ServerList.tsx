// components/ServerList.tsx
import React from 'react';
import type { Server } from '../types';
import { useTheme } from '../contexts/ThemeContext';

// Tema bazlı bileşenleri import et
import ServerListRedSparrow from './ServerListRedSparrow';
import ServerListOceanicDepths from './ServerListOceanicDepths';
import ServerListEmeraldForest from './ServerListEmeraldForest';
import ServerListRoyalAmethyst from './ServerListRoyalAmethyst';
import ServerListClassicIndigo from './ServerListClassicIndigo';

// Tüm tema bileşenlerinin kullanacağı ortak prop arayüzü
interface ServerListProps {
  servers: Server[];
  onServerSelect: (server: Server | null) => void | Promise<void>;
  activeServerId: string | undefined;
  currentView: 'friends' | 'server' | 'admin' | 'dm' | 'discover';
  onServerCreated: (server: Server) => void;
  onAdminSelect: () => void;
  onDiscoverSelect: () => void;
}

const ServerList: React.FC<ServerListProps> = (props) => {
  const { theme } = useTheme();

  // Mevcut temaya göre doğru bileşeni seç ve render et
  switch (theme.name) {
    case 'red-sparrow':
      return <ServerListRedSparrow {...props} />;
    case 'oceanic-depths':
      return <ServerListOceanicDepths {...props} />;
    case 'emerald-forest':
      return <ServerListEmeraldForest {...props} />;
    case 'royal-amethyst':
      return <ServerListRoyalAmethyst {...props} />;
    case 'classic-indigo':
      return <ServerListClassicIndigo {...props} />;
    default:
      // Herhangi bir tema bulunamazsa varsayılan olarak birini göster
      return <ServerListClassicIndigo {...props} />;
  }
};

export default ServerList;
