// components/ChannelList.tsx (Yönlendirici olarak güncellenmiş hali)
import React from 'react';
import type { Server, Channel } from '../types';
import { useTheme } from '../contexts/ThemeContext';

// Yapay zekanın oluşturduğu 5 farklı tema bileşenini import et
import ChannelListRedSparrow from './ChannelListRedSparrow';
import ChannelListOceanicDepths from './ChannelListOceanicDepths';
import ChannelListEmeraldForest from './ChannelListEmeraldForest';
import ChannelListRoyalAmethyst from './ChannelListRoyalAmethyst';
import ChannelListClassicIndigo from './ChannelListClassicIndigo';

// Orijinal ChannelList'in kullandığı prop'ları buraya taşı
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

  // Mevcut temaya göre hangi bileşenin render edileceğini seç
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
      // Varsayılan olarak bir tema göster
      return <ChannelListClassicIndigo {...props} />;
  }
};

export default ChannelList;
