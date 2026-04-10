import React, { useState } from 'react';
import { ThumbsUp, MessageSquare, Repeat2, Send, Globe, Monitor, Smartphone } from 'lucide-react';
import profileImg from '@/assets/profile.png';
import { Button } from '@/components/ui/button';

interface LinkedInPreviewProps {
  text: string;
}

const LinkedInPreview: React.FC<LinkedInPreviewProps> = ({ text }) => {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const isMobile = device === 'mobile';

  const truncated = text.length > 200;
  const [expanded, setExpanded] = useState(false);
  const displayText = expanded ? text : (truncated ? text.slice(0, 200) : text);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold text-foreground">Post Preview</h2>
        <div className="flex items-center gap-1 bg-muted/40 rounded-lg p-0.5">
          <Button
            variant={device === 'desktop' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-7 w-7"
            onClick={() => setDevice('desktop')}
          >
            <Monitor className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant={device === 'mobile' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-7 w-7"
            onClick={() => setDevice('mobile')}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Preview Area */}
      <div className="flex-1 flex items-start justify-center p-6 bg-muted/20 overflow-auto">
        <div className={`bg-card border border-border rounded-xl shadow-sm w-full transition-all ${isMobile ? 'max-w-[320px]' : 'max-w-[500px]'}`}>
          <div className="p-4">
            {/* Profile */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6 text-primary" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-foreground text-sm">Your Name</div>
                <div className="text-xs text-muted-foreground truncate">Your headline here</div>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  12h • <Globe className="w-3 h-3" />
                </div>
              </div>
            </div>

            {/* Post Content */}
            <div className={`text-foreground whitespace-pre-wrap leading-relaxed min-h-[80px] ${isMobile ? 'text-xs' : 'text-sm'}`}>
              {displayText || <span className="text-muted-foreground italic">Your formatted text will appear here...</span>}
              {truncated && !expanded && (
                <span
                  className="text-muted-foreground cursor-pointer ml-1 hover:underline"
                  onClick={() => setExpanded(true)}
                >
                  ...more
                </span>
              )}
            </div>

            {/* Engagement Stats */}
            {text && (
              <div className="flex items-center justify-between mt-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <span className="flex -space-x-1">
                    <span className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center text-[8px] text-white">👍</span>
                    <span className="w-4 h-4 rounded-full bg-red-400 flex items-center justify-center text-[8px] text-white">❤️</span>
                  </span>
                  <span className="ml-1">57</span>
                </div>
                <span>24 comments · 6 reposts</span>
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="border-t border-border px-2 py-1.5 flex items-center justify-around">
            <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-2 px-3 rounded-lg hover:bg-muted/40">
              <ThumbsUp className="w-4 h-4" /> Like
            </button>
            <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-2 px-3 rounded-lg hover:bg-muted/40">
              <MessageSquare className="w-4 h-4" /> Comment
            </button>
            <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-2 px-3 rounded-lg hover:bg-muted/40">
              <Repeat2 className="w-4 h-4" /> Repost
            </button>
            <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-2 px-3 rounded-lg hover:bg-muted/40">
              <Send className="w-4 h-4" /> Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LinkedInPreview;
