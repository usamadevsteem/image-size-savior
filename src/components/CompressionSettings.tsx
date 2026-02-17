import React from 'react';
import { Slider } from '@/components/ui/slider';
import { Settings, Zap } from 'lucide-react';

interface CompressionSettingsProps {
  quality: number;
  maxWidth: number;
  targetSize: number;
  convertToWebP: boolean;
  onQualityChange: (v: number) => void;
  onMaxWidthChange: (v: number) => void;
  onTargetSizeChange: (v: number) => void;
  onConvertToWebPChange: (v: boolean) => void;
}

const CompressionSettings: React.FC<CompressionSettingsProps> = ({
  quality, maxWidth, targetSize, convertToWebP,
  onQualityChange, onMaxWidthChange, onTargetSizeChange, onConvertToWebPChange,
}) => {
  const targetSizes = [50, 80, 100];

  return (
    <div className="p-5 rounded-xl bg-card border border-border space-y-5">
      <div className="flex items-center gap-2 text-foreground font-semibold">
        <Settings className="w-4 h-4 text-primary" />
        Compression Settings
      </div>

      {/* Quality */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Quality</span>
          <span className="font-mono text-primary">{Math.round(quality * 100)}%</span>
        </div>
        <Slider
          value={[quality * 100]}
          onValueChange={([v]) => onQualityChange(v / 100)}
          min={50}
          max={90}
          step={5}
          className="py-1"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Smaller size</span>
          <span>Better quality</span>
        </div>
      </div>

      {/* Max Width */}
      <div className="space-y-2">
        <label className="text-sm text-muted-foreground">Max Width (px)</label>
        <input
          type="number"
          value={maxWidth}
          onChange={(e) => onMaxWidthChange(Number(e.target.value) || 1200)}
          className="w-full bg-muted rounded-lg px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Target Size */}
      <div className="space-y-2">
        <label className="text-sm text-muted-foreground">Target Max Size</label>
        <div className="flex gap-2">
          {targetSizes.map(size => (
            <button
              key={size}
              onClick={() => onTargetSizeChange(size)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all
                ${targetSize === size
                  ? 'gradient-primary text-primary-foreground glow-primary-sm'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
            >
              {size}KB
            </button>
          ))}
        </div>
      </div>

      {/* Convert to WebP */}
      <label className="flex items-center gap-3 cursor-pointer group">
        <div
          className={`w-10 h-6 rounded-full transition-colors relative
            ${convertToWebP ? 'bg-primary' : 'bg-muted'}`}
          onClick={() => onConvertToWebPChange(!convertToWebP)}
        >
          <div className={`absolute top-1 w-4 h-4 rounded-full bg-foreground transition-transform
            ${convertToWebP ? 'translate-x-5' : 'translate-x-1'}`}
          />
        </div>
        <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
          Convert all to WebP
        </span>
      </label>
    </div>
  );
};

export default CompressionSettings;
