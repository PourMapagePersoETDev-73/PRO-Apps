import {
  Activity,
  BookOpen,
  Box,
  Calculator,
  Calendar,
  Compass,
  Cpu,
  Flame,
  Gauge,
  Globe,
  Layers,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import type { AppIconName } from '../types/app';

interface AppIconProps {
  name: AppIconName;
  className?: string;
}

export function AppIcon({ name, className = 'w-5 h-5' }: AppIconProps) {
  switch (name) {
    case 'layers':
      return <Layers className={className} strokeWidth={1.85} />;
    case 'flame':
      return <Flame className={className} strokeWidth={1.85} />;
    case 'box':
      return <Box className={className} strokeWidth={1.85} />;
    case 'calendar':
      return <Calendar className={className} strokeWidth={1.85} />;
    case 'calculator':
      return <Calculator className={className} strokeWidth={1.85} />;
    case 'wrench':
      return <Wrench className={className} strokeWidth={1.85} />;
    case 'gauge':
      return <Gauge className={className} strokeWidth={1.85} />;
    case 'cpu':
      return <Cpu className={className} strokeWidth={1.85} />;
    case 'globe':
      return <Globe className={className} strokeWidth={1.85} />;
    case 'activity':
      return <Activity className={className} strokeWidth={1.85} />;
    case 'compass':
      return <Compass className={className} strokeWidth={1.85} />;
    case 'trending-up':
      return <TrendingUp className={className} strokeWidth={1.85} />;
    case 'book-open':
      return <BookOpen className={className} strokeWidth={1.85} />;
    default:
      return <Layers className={className} strokeWidth={1.85} />;
  }
}
