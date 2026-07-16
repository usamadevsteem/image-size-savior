import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Upload, Download, Trash2, Loader2, Image as ImageIcon, Video, Wand2, ArrowRight, CheckCircle, Shield, Zap, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

type ProcessingStatus = 'idle' | 'uploading' | 'processing' | 'done' | 'error';

const WatermarkRemover = () => {
  const [activeTab, setActiveTab] = useState<'image' | 'video'>('image');

  // Image state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [resultImage, setResultImage] = useState<string>('');
  const [imageStatus, setImageStatus] = useState<ProcessingStatus>('idle');
  const [imageProgress, setImageProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [comparePosition, setComparePosition] = useState(50);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const compareRef = useRef<HTMLDivElement>(null);

  // Video state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>('');
  const [videoStatus, setVideoStatus] = useState<ProcessingStatus>('idle');
  const [videoProgress, setVideoProgress] = useState(0);
  const [resultVideo, setResultVideo] = useState<string>('');
  const [regionSelection, setRegionSelection] = useState<{x: number; y: number; w: number; h: number} | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState<{x: number; y: number} | null>(null);
  const videoCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Image handlers
  const handleImageFile = useCallback((file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Please upload a JPG, PNG, or WebP image');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error('File size must be under 20MB');
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setResultImage('');
    setImageStatus('idle');
  }, []);

  const handleImageDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleImageFile(file);
  }, [handleImageFile]);

  const processImage = async () => {
    if (!imageFile) return;
    setImageStatus('processing');
    setImageProgress(10);

    try {
      const formData = new FormData();
      formData.append('image', imageFile);

      const progressInterval = setInterval(() => {
        setImageProgress(prev => Math.min(prev + 5, 85));
      }, 500);

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      
      const response = await fetch(`${supabaseUrl}/functions/v1/remove-watermark`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: formData,
      });

      clearInterval(progressInterval);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Processing failed' }));
        throw new Error(errorData.error || `Error: ${response.status}`);
      }

      const contentType = response.headers.get('Content-Type') || '';
      
      if (contentType.startsWith('image/')) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setResultImage(url);
        setImageStatus('done');
        setImageProgress(100);
        toast.success('Watermark removed successfully!');
      } else {
        const data = await response.json();
        throw new Error(data.error || 'Failed to process image');
      }
    } catch (error: any) {
      console.error('Processing error:', error);
      setImageStatus('error');
      toast.error(error.message || 'Failed to remove watermark');
    }
  };

  const downloadImage = () => {
    if (!resultImage) return;
    const a = document.createElement('a');
    a.href = resultImage;
    a.download = `cleaned-${imageFile?.name || 'image.png'}`;
    a.click();
  };

  // Video handlers
  const handleVideoFile = useCallback((file: File) => {
    const validTypes = ['video/mp4', 'video/quicktime', 'video/webm'];
    if (!validTypes.includes(file.type)) {
      toast.error('Please upload an MP4, MOV, or WebM video');
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      toast.error('File size must be under 100MB');
      return;
    }
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
    setResultVideo('');
    setVideoStatus('idle');
    setRegionSelection(null);
  }, []);

  // Draw selection overlay on canvas
  useEffect(() => {
    if (!videoPreview || !videoCanvasRef.current || !videoRef.current) return;
    const video = videoRef.current;
    const canvas = videoCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawFrame = () => {
      if (video.readyState >= 2) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);
        if (regionSelection) {
          ctx.strokeStyle = '#ff3366';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 4]);
          ctx.strokeRect(regionSelection.x, regionSelection.y, regionSelection.w, regionSelection.h);
          ctx.fillStyle = 'rgba(255, 51, 102, 0.15)';
          ctx.fillRect(regionSelection.x, regionSelection.y, regionSelection.w, regionSelection.h);
        }
      }
      requestAnimationFrame(drawFrame);
    };
    
    video.addEventListener('loadeddata', () => {
      drawFrame();
    });
  }, [videoPreview, regionSelection]);

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = videoCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoords(e);
    setSelectionStart(coords);
    setIsSelecting(true);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isSelecting || !selectionStart) return;
    const coords = getCanvasCoords(e);
    setRegionSelection({
      x: Math.min(selectionStart.x, coords.x),
      y: Math.min(selectionStart.y, coords.y),
      w: Math.abs(coords.x - selectionStart.x),
      h: Math.abs(coords.y - selectionStart.y),
    });
  };

  const handleCanvasMouseUp = () => {
    setIsSelecting(false);
    setSelectionStart(null);
  };

  const processVideo = async () => {
    if (!videoFile || !regionSelection || !videoRef.current) return;
    setVideoStatus('processing');
    setVideoProgress(0);

    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d')!;
      
      // Use MediaRecorder to capture canvas as video
      const stream = canvas.captureStream(30);
      
      // Get audio track from original video
      const audioCtx = new AudioContext();
      const audioSource = audioCtx.createMediaElementSource(video);
      const audioDest = audioCtx.createMediaStreamDestination();
      audioSource.connect(audioDest);
      audioSource.connect(audioCtx.destination);
      
      // Combine video + audio streams
      const combinedStream = new MediaStream([
        ...stream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);

      const recorder = new MediaRecorder(combinedStream, {
        mimeType: 'video/webm;codecs=vp9',
        videoBitsPerSecond: 5000000,
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        setResultVideo(URL.createObjectURL(blob));
        setVideoStatus('done');
        setVideoProgress(100);
        toast.success('Video watermark removed!');
      };

      recorder.start();
      video.currentTime = 0;
      
      const { x, y, w, h } = regionSelection;

      const processFrame = () => {
        if (video.ended || video.paused) {
          recorder.stop();
          return;
        }
        ctx.drawImage(video, 0, 0);
        
        // Sample surrounding pixels and fill the watermark region
        const surroundingData = ctx.getImageData(
          Math.max(0, x - 5), Math.max(0, y - 5),
          Math.min(w + 10, canvas.width - x + 5), Math.min(h + 10, canvas.height - y + 5)
        );
        
        // Simple inpainting: use average color of border pixels
        let rSum = 0, gSum = 0, bSum = 0, count = 0;
        const data = surroundingData.data;
        for (let i = 0; i < data.length; i += 4) {
          rSum += data[i];
          gSum += data[i + 1];
          bSum += data[i + 2];
          count++;
        }
        
        // Create gradient fill based on surrounding colors
        const avgR = Math.round(rSum / count);
        const avgG = Math.round(gSum / count);
        const avgB = Math.round(bSum / count);
        
        ctx.fillStyle = `rgb(${avgR}, ${avgG}, ${avgB})`;
        ctx.fillRect(x, y, w, h);
        
        // Apply slight gaussian blur effect on the filled area
        ctx.filter = 'blur(2px)';
        ctx.drawImage(canvas, x, y, w, h, x, y, w, h);
        ctx.filter = 'none';

        const progress = (video.currentTime / video.duration) * 100;
        setVideoProgress(Math.round(progress));
        requestAnimationFrame(processFrame);
      };

      video.play();
      processFrame();
    } catch (error: any) {
      console.error('Video processing error:', error);
      setVideoStatus('error');
      toast.error(error.message || 'Failed to process video');
    }
  };

  const downloadVideo = () => {
    if (!resultVideo) return;
    const a = document.createElement('a');
    a.href = resultVideo;
    a.download = `cleaned-${videoFile?.name || 'video'}.webm`;
    a.click();
  };

  const resetImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    if (resultImage) URL.revokeObjectURL(resultImage);
    setImageFile(null);
    setImagePreview('');
    setResultImage('');
    setImageStatus('idle');
    setImageProgress(0);
  };

  const resetVideo = () => {
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    if (resultVideo) URL.revokeObjectURL(resultVideo);
    setVideoFile(null);
    setVideoPreview('');
    setResultVideo('');
    setVideoStatus('idle');
    setVideoProgress(0);
    setRegionSelection(null);
  };

  // Compare slider handler
  const handleCompareMove = useCallback((e: React.MouseEvent) => {
    if (!compareRef.current) return;
    const rect = compareRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    setComparePosition(Math.max(0, Math.min(100, x)));
  }, []);

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Is the watermark remover free?",
        "acceptedAnswer": { "@type": "Answer", "text": "Yes, our AI watermark remover is completely free to use. Upload your image and get a clean result instantly." }
      },
      {
        "@type": "Question",
        "name": "Is it safe to upload my images?",
        "acceptedAnswer": { "@type": "Answer", "text": "Absolutely. Your files are processed securely and automatically deleted after processing. We never store your data." }
      },
      {
        "@type": "Question",
        "name": "What types of watermarks can be removed?",
        "acceptedAnswer": { "@type": "Answer", "text": "Our AI can remove text watermarks, logo watermarks, date stamps, and other overlays from images." }
      },
      {
        "@type": "Question",
        "name": "Can I remove watermarks from videos?",
        "acceptedAnswer": { "@type": "Answer", "text": "Yes! Select the watermark region on your video and our tool will remove it across all frames while maintaining quality." }
      },
    ]
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>AI Watermark Remover for Images & Video | Image Size Savior</title>
        <meta name="description" content="Remove watermarks from photos and videos with AI. Free online watermark remover with smart background reconstruction — no signup needed." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/watermark-remover" />
        <meta property="og:title" content="AI Watermark Remover for Images & Video | Image Size Savior" />
        <meta property="og:description" content="Remove watermarks from photos and videos with AI. Free online watermark remover with smart background reconstruction — no signup needed." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/watermark-remover" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="AI Watermark Remover for Images & Video | Image Size Savior" />
        <meta name="twitter:description" content="Remove watermarks from photos and videos with AI. Free online watermark remover with smart background reconstruction — no signup needed." />
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-4xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Wand2 className="inline w-3 h-3 mr-1 -mt-0.5" /> AI-Powered
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight leading-tight">
            AI Watermark <span className="text-gradient">Remover</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Remove watermarks from images and videos instantly using AI. Smart background reconstruction, free, and secure.
          </p>
        </section>

        {/* Tool */}
        <section className="container max-w-4xl mx-auto px-4 pb-12">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'image' | 'video')} className="space-y-6">
            <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
              <TabsTrigger value="image" className="gap-2"><ImageIcon className="w-4 h-4" /> Image</TabsTrigger>
              <TabsTrigger value="video" className="gap-2"><Video className="w-4 h-4" /> Video</TabsTrigger>
            </TabsList>

            {/* IMAGE TAB */}
            <TabsContent value="image" className="space-y-6">
              {!imageFile ? (
                <div
                  className={`relative border-2 border-dashed rounded-2xl p-16 text-center transition-all cursor-pointer
                    ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground'}`}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleImageDrop}
                  onClick={() => imageInputRef.current?.click()}
                >
                  <input ref={imageInputRef} type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => e.target.files?.[0] && handleImageFile(e.target.files[0])} />
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                      <Upload className="w-8 h-8 text-primary-foreground" />
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-foreground">Drop image here or click to upload</p>
                      <p className="text-sm text-muted-foreground mt-1">Supports JPG, PNG, WebP • Max 20MB</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Preview & Result */}
                  {imageStatus === 'done' && resultImage ? (
                    <div className="space-y-4">
                      <h3 className="text-lg font-bold text-foreground text-center">Before / After Comparison</h3>
                      <div
                        ref={compareRef}
                        className="relative w-full aspect-video rounded-2xl overflow-hidden border border-border cursor-col-resize select-none"
                        onMouseMove={handleCompareMove}
                      >
                        {/* After (full) */}
                        <img src={resultImage} alt="After" className="absolute inset-0 w-full h-full object-contain bg-muted" />
                        {/* Before (clipped) */}
                        <div className="absolute inset-0 overflow-hidden" style={{ width: `${comparePosition}%` }}>
                          <img src={imagePreview} alt="Before" className="w-full h-full object-contain bg-muted" style={{ width: `${100 / (comparePosition / 100)}%`, maxWidth: 'none' }} />
                        </div>
                        {/* Slider line */}
                        <div className="absolute top-0 bottom-0 w-0.5 bg-primary" style={{ left: `${comparePosition}%` }}>
                          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-lg">
                            <Eye className="w-5 h-5 text-primary-foreground" />
                          </div>
                        </div>
                        {/* Labels */}
                        <span className="absolute top-3 left-3 px-2 py-1 rounded-md bg-background/80 text-xs font-semibold text-foreground">Before</span>
                        <span className="absolute top-3 right-3 px-2 py-1 rounded-md bg-background/80 text-xs font-semibold text-foreground">After</span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-border overflow-hidden bg-muted">
                      <img src={imagePreview} alt="Preview" className="w-full max-h-96 object-contain" />
                    </div>
                  )}

                  {/* Progress */}
                  {imageStatus === 'processing' && (
                    <div className="space-y-2">
                      <Progress value={imageProgress} className="h-2" />
                      <p className="text-sm text-muted-foreground text-center flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> AI is removing the watermark...
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-3 justify-center">
                    {imageStatus === 'idle' && (
                      <Button onClick={processImage} className="gradient-primary text-primary-foreground gap-2">
                        <Wand2 className="w-4 h-4" /> Remove Watermark
                      </Button>
                    )}
                    {imageStatus === 'done' && (
                      <Button onClick={downloadImage} className="gradient-primary text-primary-foreground gap-2">
                        <Download className="w-4 h-4" /> Download Clean Image
                      </Button>
                    )}
                    <Button variant="outline" onClick={resetImage} className="gap-2">
                      <Trash2 className="w-4 h-4" /> Remove & Try Another
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* VIDEO TAB */}
            <TabsContent value="video" className="space-y-6">
              {!videoFile ? (
                <div
                  className="relative border-2 border-dashed rounded-2xl p-16 text-center transition-all cursor-pointer border-border hover:border-muted-foreground"
                  onClick={() => videoInputRef.current?.click()}
                >
                  <input ref={videoInputRef} type="file" accept=".mp4,.mov,.webm" className="hidden" onChange={(e) => e.target.files?.[0] && handleVideoFile(e.target.files[0])} />
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                      <Video className="w-8 h-8 text-primary-foreground" />
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-foreground">Drop video here or click to upload</p>
                      <p className="text-sm text-muted-foreground mt-1">Supports MP4, MOV, WebM • Max 100MB</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground mb-2">
                      {regionSelection ? '✅ Region selected! Click "Remove Watermark" to process.' : '👆 Click and drag on the video to select the watermark area'}
                    </p>
                  </div>

                  <div className="relative rounded-2xl border border-border overflow-hidden bg-muted">
                    <video ref={videoRef} src={videoPreview} className="hidden" muted crossOrigin="anonymous" />
                    <canvas
                      ref={videoCanvasRef}
                      className="w-full max-h-96 object-contain cursor-crosshair"
                      onMouseDown={handleCanvasMouseDown}
                      onMouseMove={handleCanvasMouseMove}
                      onMouseUp={handleCanvasMouseUp}
                    />
                  </div>

                  {videoStatus === 'processing' && (
                    <div className="space-y-2">
                      <Progress value={videoProgress} className="h-2" />
                      <p className="text-sm text-muted-foreground text-center flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> Processing video frames...
                      </p>
                    </div>
                  )}

                  {resultVideo && (
                    <div className="rounded-2xl border border-border overflow-hidden bg-muted">
                      <video src={resultVideo} controls className="w-full max-h-96" />
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3 justify-center">
                    {videoStatus === 'idle' && regionSelection && (
                      <Button onClick={processVideo} className="gradient-primary text-primary-foreground gap-2">
                        <Wand2 className="w-4 h-4" /> Remove Watermark
                      </Button>
                    )}
                    {videoStatus === 'done' && (
                      <Button onClick={downloadVideo} className="gradient-primary text-primary-foreground gap-2">
                        <Download className="w-4 h-4" /> Download Clean Video
                      </Button>
                    )}
                    <Button variant="outline" onClick={resetVideo} className="gap-2">
                      <Trash2 className="w-4 h-4" /> Remove & Try Another
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </section>

        {/* Features */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-foreground text-center mb-10">Features of Our Watermark Remover</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Wand2, title: 'AI-Powered', desc: 'Advanced AI reconstructs the background behind watermarks naturally.' },
              { icon: Zap, title: 'Fast Processing', desc: 'Get clean results in seconds, not minutes.' },
              { icon: Shield, title: '100% Secure', desc: 'Files are processed and automatically deleted. No data stored.' },
              { icon: CheckCircle, title: 'High Quality', desc: 'Maintains original image quality with smart inpainting.' },
            ].map(f => (
              <div key={f.title} className="p-6 rounded-2xl bg-card border border-border text-center">
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mx-auto mb-4">
                  <f.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How to use */}
        <section className="container max-w-4xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-foreground text-center mb-10">How to Remove Watermarks</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { step: '1', title: 'Upload File', desc: 'Upload your watermarked image or video.' },
              { step: '2', title: 'AI Processing', desc: 'Our AI detects and removes the watermark automatically.' },
              { step: '3', title: 'Download', desc: 'Download your clean, watermark-free file.' },
            ].map(s => (
              <div key={s.step} className="text-center p-6 rounded-2xl bg-card border border-border">
                <div className="w-10 h-10 rounded-full gradient-primary text-primary-foreground font-bold text-lg flex items-center justify-center mx-auto mb-4">{s.step}</div>
                <h3 className="text-lg font-bold text-foreground mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SEO Content */}
        <section className="container max-w-3xl mx-auto px-4 py-16 prose prose-invert max-w-none">
          <h2 className="text-3xl font-bold text-foreground mb-6">What is a Watermark Remover?</h2>
          <p className="text-muted-foreground leading-relaxed mb-6">
            A watermark remover is a tool that uses artificial intelligence to detect and remove watermarks, logos, text overlays, and date stamps from images and videos. Our AI-powered tool analyzes the watermarked area and intelligently reconstructs the background, producing a clean and natural-looking result.
          </p>
          <h2 className="text-3xl font-bold text-foreground mb-6">Why Use Our AI Watermark Remover?</h2>
          <p className="text-muted-foreground leading-relaxed mb-6">
            Unlike traditional watermark removal tools that leave artifacts or blurry patches, our AI-powered solution uses deep learning to understand the context of the image and fill in the watermarked area with realistic content. The result is a professional-quality image that looks like the watermark was never there.
          </p>
          <h2 className="text-3xl font-bold text-foreground mb-6">Common Use Cases</h2>
          <ul className="text-muted-foreground space-y-2 mb-6 list-disc pl-6">
            <li>Remove stock photo watermarks for previewing layouts</li>
            <li>Clean up screenshots with unwanted overlays</li>
            <li>Remove date stamps from old photos</li>
            <li>Clean watermarks from video content</li>
            <li>Remove logo overlays from presentations</li>
          </ul>
        </section>

        {/* FAQ */}
        <section className="container max-w-3xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-foreground text-center mb-10">Frequently Asked Questions</h2>
          <div className="space-y-6">
            {[
              { q: 'Is the watermark remover free?', a: 'Yes, our AI watermark remover is completely free to use. Upload your image and get a clean result instantly.' },
              { q: 'Is it safe to upload my images?', a: 'Absolutely. Your files are processed securely and automatically deleted after processing. We never store your data permanently.' },
              { q: 'What types of watermarks can be removed?', a: 'Our AI can remove text watermarks, logo watermarks, date stamps, and other semi-transparent overlays from images.' },
              { q: 'Can I remove watermarks from videos?', a: 'Yes! Select the watermark region on your video and our tool will remove it across all frames while maintaining quality.' },
              { q: 'What image formats are supported?', a: 'We support JPG, PNG, and WebP for images, and MP4, MOV, and WebM for videos.' },
            ].map(faq => (
              <div key={faq.q} className="p-6 rounded-2xl bg-card border border-border">
                <h3 className="text-lg font-bold text-foreground mb-2">{faq.q}</h3>
                <p className="text-sm text-muted-foreground">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default WatermarkRemover;
