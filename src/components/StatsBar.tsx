import React from 'react';
import { formatFileSize } from '@/lib/compression';
import type { ImageFile } from '@/lib/compression';
import { HardDrive, Image, TrendingDown, CheckCircle } from 'lucide-react';

interface StatsBarProps {
  images: ImageFile[];
}

const StatsBar: React.FC<StatsBarProps> = ({ images }) => {
  const totalOriginal = images.reduce((sum, img) => sum + img.originalSize, 0);
  const totalCompressed = images
    .filter(img => img.compressedSize !== null)
    .reduce((sum, img) => sum + (img.compressedSize || 0), 0);
  const totalSaved = totalOriginal - totalCompressed;
  const doneCount = images.filter(img => img.status === 'done' || img.status === 'skipped').length;

  const stats = [
    {
      icon: Image,
      label: 'Total Images',
      value: images.length.toString(),
    },
    {
      icon: HardDrive,
      label: 'Original Size',
      value: formatFileSize(totalOriginal),
    },
    {
      icon: TrendingDown,
      label: 'Space Saved',
      value: totalSaved > 0 ? formatFileSize(totalSaved) : '—',
      highlight: true,
    },
    {
      icon: CheckCircle,
      label: 'Completed',
      value: `${doneCount}/${images.length}`,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={`p-4 rounded-xl border transition-all
            ${stat.highlight && totalSaved > 0
              ? 'bg-primary/5 border-primary/20 glow-primary-sm'
              : 'bg-card border-border'
            }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <stat.icon className={`w-4 h-4 ${stat.highlight && totalSaved > 0 ? 'text-primary' : 'text-muted-foreground'}`} />
            <span className="text-xs text-muted-foreground">{stat.label}</span>
          </div>
          <p className={`text-xl font-bold font-mono ${stat.highlight && totalSaved > 0 ? 'text-primary' : 'text-foreground'}`}>
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
};

export default StatsBar;
