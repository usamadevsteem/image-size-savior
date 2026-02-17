import React, { useCallback, useState } from 'react';
import { Upload, Link, Image } from 'lucide-react';
import { generateId, type ImageFile } from '@/lib/compression';

interface DropZoneProps {
  onImagesAdded: (images: ImageFile[]) => void;
}

const DropZone: React.FC<DropZoneProps> = ({ onImagesAdded }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlText, setUrlText] = useState('');

  const handleFiles = useCallback((files: FileList | File[]) => {
    const validTypes = ['image/webp', 'image/jpeg', 'image/png', 'image/jpg'];
    const imageFiles: ImageFile[] = Array.from(files)
      .filter(f => validTypes.includes(f.type))
      .map(f => ({
        id: generateId(),
        file: f,
        name: f.name,
        originalSize: f.size,
        compressedSize: null,
        compressedBlob: null,
        status: 'pending' as const,
        progress: 0,
        preview: URL.createObjectURL(f),
      }));
    if (imageFiles.length > 0) onImagesAdded(imageFiles);
  }, [onImagesAdded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleFiles(e.target.files);
  }, [handleFiles]);

  const handleUrlSubmit = useCallback(() => {
    const urls = urlText
      .split('\n')
      .map(u => u.trim())
      .filter(u => u.length > 0 && (u.startsWith('http://') || u.startsWith('https://')))
      .slice(0, 500);

    const imageFiles: ImageFile[] = urls.map(url => ({
      id: generateId(),
      file: null,
      url,
      name: url.split('/').pop() || 'image.webp',
      originalSize: 0,
      compressedSize: null,
      compressedBlob: null,
      status: 'pending' as const,
      progress: 0,
    }));

    if (imageFiles.length > 0) {
      onImagesAdded(imageFiles);
      setUrlText('');
      setShowUrlInput(false);
    }
  }, [urlText, onImagesAdded]);

  return (
    <div className="space-y-4">
      <div
        className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-300 cursor-pointer
          ${isDragging ? 'drop-zone-active border-primary glow-primary' : 'border-border hover:border-muted-foreground'}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => document.getElementById('file-input')?.click()}
      >
        <input
          id="file-input"
          type="file"
          multiple
          accept=".webp,.jpg,.jpeg,.png"
          className="hidden"
          onChange={handleFileInput}
        />
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
            <Upload className="w-8 h-8 text-primary-foreground" />
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground">
              Drop images here or click to upload
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Supports WebP, JPG, PNG • Up to 300 images
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={(e) => { e.stopPropagation(); setShowUrlInput(!showUrlInput); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors text-sm font-medium"
        >
          <Link className="w-4 h-4" />
          Paste Image URLs
        </button>
        <span className="text-xs text-muted-foreground">Up to 500 URLs</span>
      </div>

      {showUrlInput && (
        <div className="animate-fade-in space-y-3 p-4 rounded-lg bg-card border border-border">
          <textarea
            value={urlText}
            onChange={(e) => setUrlText(e.target.value)}
            placeholder={"https://example.com/image1.webp\nhttps://example.com/image2.jpg\n..."}
            className="w-full h-32 bg-muted rounded-lg p-3 text-sm font-mono text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button
            onClick={handleUrlSubmit}
            className="px-4 py-2 rounded-lg gradient-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity"
          >
            Add URLs
          </button>
        </div>
      )}
    </div>
  );
};

export default DropZone;
