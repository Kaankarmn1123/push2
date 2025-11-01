// src/components/ChannelList.tsx
import React from 'react';
import type { Server, Channel } from '../types';
import { useTheme } from '../contexts/ThemeContext';

// Tema bazlı bileşenleri import et
import ChannelListRedSparrow from './ChannelListRedSparrow';
import ChannelListOceanicDepths from './ChannelListOceanicDepths';
import ChannelListEmeraldForest from './ChannelListEmeraldForest';
import ChannelListRoyalAmethyst from './ChannelListRoyalAmethyst';
import ChannelListClassicIndigo from './ChannelListClassicIndigo';

// Tüm tema bileşenlerinin kullanacağı ortak prop arayüzü
interface ChannelListProps {
    server: Server;
    onChannelSelect: (channel: Channel) => void;
    activeChannelId: string | undefined;
    onServerUpdate: (updatedServer: Server) => void;
    agora: any;
    showLegacyVoiceControls: boolean;
    isCollapsed: boolean;
    onToggle: () => void;
}

const ChannelList: React.FC<ChannelListProps> = (props) => {
  const { theme } = useTheme();

  // Mevcut temaya göre doğru bileşeni seç ve render et
  switch (theme.name) {
    case 'red-sparrow':
      return <ChannelListRedSparrow {...props} />;
    case 'oceanic-depths':
      return <ChannelListOceanicDepths {...props} />;
    case 'emerald-forest':
      return <ChannelListEmeraldForest {...props} />;
    case 'royal-amethyst':
      return <ChannelListRoyalAmethyst {...props} />;
    case 'classic-indigo':
      return <ChannelListClassicIndigo {...props} />;
    default:
      // Herhangi bir tema bulunamazsa varsayılan olarak birini göster
      return <ChannelListClassicIndigo {...props} />;
  }
};

export default ChannelList;