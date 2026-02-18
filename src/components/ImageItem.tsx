import React from 'react';
import { formatFileSize, getReductionPercent } from '@/lib/compression';
import { downloadSingle } from '@/lib/download';
import type { ImageFile } from '@/lib/compression';
import { Download, CheckCircle, XCircle, Loader2, SkipForward } from 'lucide-react';

interface ImageItemProps {
  image: ImageFile;
}

const ImageItem: React.FC<ImageItemProps> = ({ image }) => {
  const reduction = image.compressedSize !== null
    ? getReductionPercent(image.originalSize, image.compressedSize)
    : null;

  return (
    <div className="flex items-center gap-4 p-3 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors animate-fade-in">
      {/* Thumbnail */}
      <div className="w-12 h-12 rounded-lg bg-muted flex-shrink-0 overflow-hidden">
        {image.preview && (
          <img src={image.preview} alt="" className="w-full h-full object-cover" />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{image.name}</p>
        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
          <span className="font-mono">{formatFileSize(image.originalSize)}</span>
          {image.compressedSize !== null && (
            <>
              <span>→</span>
              <span className="font-mono text-primary">{formatFileSize(image.compressedSize)}</span>
              {reduction !== null && reduction > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium">
                  -{reduction}%
                </span>
              )}
            </>
          )}
        </div>

        {/* Progress bar */}
        {image.status === 'processing' && (
          <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full gradient-primary rounded-full transition-all duration-300"
              style={{ width: `${image.progress}%` }}
            />
          </div>
        )}
      </div>

      {/* Status / Actions */}
      <div className="flex-shrink-0">
        {image.status === 'pending' && (
          <span className="text-xs text-muted-foreground px-2 py-1 rounded bg-muted">Pending</span>
        )}
        {image.status === 'processing' && (
          <Loader2 className="w-5 h-5 text-primary animate-spin" />
        )}
        {image.status === 'done' && (
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-primary" />
            <button
              onClick={() => downloadSingle(image)}
              className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
              title="Download"
            >
              <Download className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          </div>
        )}
        {image.status === 'skipped' && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <SkipForward className="w-3 h-3" />
              <span>Already small</span>
            </div>
            {image.compressedBlob && (
              <button
                onClick={() => downloadSingle(image)}
                className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
                title="Download original"
              >
                <Download className="w-4 h-4 text-muted-foreground hover:text-foreground" />
              </button>
            )}
          </div>
        )}
        {image.status === 'error' && (
          <div className="flex items-center gap-1 text-xs text-destructive" title={image.error}>
            <XCircle className="w-4 h-4" />
            <span>Failed</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageItem;
