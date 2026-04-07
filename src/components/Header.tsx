import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Zap, Menu, X, Search, Minimize2, RefreshCw, ImageOff, Ratio, Scissors, Palette, FileText, Package, Linkedin, Info, Shield, ScrollText, LayoutGrid, Wand2 } from 'lucide-react';

const navLinks = [
  { label: 'Home', path: '/' },
  { label: 'More Tools', path: '/more-tools' },
  { label: 'About', path: '/about' },
  { label: 'Privacy Policy', path: '/privacy' },
  { label: 'Terms', path: '/terms' },
];

type SearchItem = {
  label: string;
  path: string;
  icon: React.ElementType;
  category: string;
  keywords: string[];
};

const searchableItems: SearchItem[] = [
  // Tools
  { label: 'Image Compressor', path: '/', icon: Minimize2, category: 'Tools', keywords: ['compress', 'optimize', 'reduce', 'size', 'webp', 'bulk', 'image'] },
  { label: 'Image Format Converter', path: '/converter', icon: RefreshCw, category: 'Tools', keywords: ['convert', 'format', 'png', 'jpg', 'webp', 'svg', 'gif', 'avif', 'tiff', 'heic'] },
  { label: 'Background Remover', path: '/background-remover', icon: ImageOff, category: 'Tools', keywords: ['background', 'remove', 'transparent', 'cutout', 'ai', 'bg'] },
  { label: 'Image Resizer', path: '/image-resizer', icon: Ratio, category: 'Tools', keywords: ['resize', 'dimension', 'scale', 'width', 'height', 'social media'] },
  { label: 'Image Cropper', path: '/image-cropper', icon: Scissors, category: 'Tools', keywords: ['crop', 'cut', 'trim', 'aspect ratio'] },
  { label: 'Color Palette Extractor', path: '/color-palette', icon: Palette, category: 'Tools', keywords: ['color', 'palette', 'extract', 'hex', 'rgb', 'dominant'] },
  { label: 'PDF Compressor', path: '/pdf-compress', icon: FileText, category: 'Tools', keywords: ['pdf', 'compress', 'reduce', 'document'] },
  { label: 'Bulk Image Downloader', path: '/bulk-downloader', icon: Package, category: 'Tools', keywords: ['download', 'bulk', 'url', 'zip', 'batch'] },
  { label: 'LinkedIn Text Formatter', path: '/linkedin-formatter', icon: Linkedin, category: 'Tools', keywords: ['linkedin', 'text', 'format', 'bold', 'italic', 'unicode', 'post', 'font'] },
  { label: 'MP4 to MP3 Converter', path: '/mp4-to-mp3', icon: Minimize2, category: 'Tools', keywords: ['mp4', 'mp3', 'video', 'audio', 'convert', 'music', 'extract'] },
  { label: 'Watermark Remover', path: '/watermark-remover', icon: Wand2, category: 'Tools', keywords: ['watermark', 'remove', 'logo', 'text', 'overlay', 'clean', 'ai', 'inpainting'] },
  // Pages
  { label: 'All Tools', path: '/more-tools', icon: LayoutGrid, category: 'Pages', keywords: ['all', 'tools', 'directory', 'list', 'more'] },
  { label: 'About Us', path: '/about', icon: Info, category: 'Pages', keywords: ['about', 'who', 'team', 'company', 'info'] },
  { label: 'Privacy Policy', path: '/privacy', icon: Shield, category: 'Pages', keywords: ['privacy', 'policy', 'data', 'cookies', 'gdpr'] },
  { label: 'Terms of Service', path: '/terms', icon: ScrollText, category: 'Pages', keywords: ['terms', 'service', 'conditions', 'legal', 'tos'] },
];

const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const filteredResults = useMemo(() => {
    if (!searchQuery.trim()) return searchableItems;
    const q = searchQuery.toLowerCase();
    return searchableItems.filter(item =>
      item.label.toLowerCase().includes(q) ||
      item.keywords.some(k => k.includes(q))
    );
  }, [searchQuery]);

  const groupedResults = useMemo(() => {
    const groups: Record<string, SearchItem[]> = {};
    filteredResults.forEach(item => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return groups;
  }, [filteredResults]);

  useEffect(() => {
    if (searchOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [searchOpen]);

  // Close search on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setSearchQuery('');
      }
    };
    if (searchOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [searchOpen]);

  // Keyboard shortcut Ctrl+K
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
        setSearchQuery('');
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  const handleItemClick = (path: string) => {
    setSearchOpen(false);
    setSearchQuery('');
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl" ref={searchRef}>
      <div className="container max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center group-hover:glow-primary transition-all">
            <Zap className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <span className="text-lg font-bold text-foreground tracking-tight">ImageSizePro</span>
            <span className="hidden sm:inline text-xs text-muted-foreground ml-2">Bulk WebP Optimizer</span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map(link => (
            <Link
              key={link.path}
              to={link.path}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors
                ${location.pathname === link.path
                  ? 'text-primary bg-primary/10'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Search Button & Mobile Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setSearchOpen(!searchOpen); setSearchQuery(''); }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            aria-label="Search"
          >
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline text-xs text-muted-foreground">Ctrl+K</span>
          </button>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background animate-fade-in">
          <nav className="container max-w-6xl mx-auto px-4 py-3 flex flex-col gap-1">
            {navLinks.map(link => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                  ${location.pathname === link.path
                    ? 'text-primary bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                  }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}

      {/* Search Overlay */}
      {searchOpen && (
        <div className="border-t border-border bg-background animate-fade-in shadow-lg">
          <div className="container max-w-6xl mx-auto px-4 py-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search tools, pages, features..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-secondary border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Results */}
            <div className="mt-4 max-h-80 overflow-y-auto">
              {Object.keys(groupedResults).length > 0 ? (
                Object.entries(groupedResults).map(([category, items]) => (
                  <div key={category} className="mb-4 last:mb-0">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">{category}</p>
                    <div className="space-y-0.5">
                      {items.map(item => (
                        <button
                          key={item.path}
                          onClick={() => handleItemClick(item.path)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm font-medium transition-colors
                            ${location.pathname === item.path
                              ? 'text-primary bg-primary/10'
                              : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                            }`}
                        >
                          <item.icon className="w-4 h-4 text-primary shrink-0" />
                          <span className="flex-1">{item.label}</span>
                          {location.pathname === item.path && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary">Current</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Search className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No results for "<span className="text-foreground font-medium">{searchQuery}</span>"</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;