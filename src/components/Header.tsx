import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Zap, Menu, X, Search, Minimize2, RefreshCw, ImageOff, Ratio, Scissors, Palette, FileText, Package, Linkedin, Type } from 'lucide-react';

const navLinks = [
  { label: 'Home', path: '/' },
  { label: 'More Tools', path: '/more-tools' },
  { label: 'About', path: '/about' },
  { label: 'Privacy Policy', path: '/privacy' },
  { label: 'Terms', path: '/terms' },
];

const allTools = [
  { label: 'Image Compressor', path: '/', icon: Minimize2 },
  { label: 'Image Format Converter', path: '/converter', icon: RefreshCw },
  { label: 'Background Remover', path: '/background-remover', icon: ImageOff },
  { label: 'Image Resizer', path: '/image-resizer', icon: Ratio },
  { label: 'Image Cropper', path: '/image-cropper', icon: Scissors },
  { label: 'Color Palette Extractor', path: '/color-palette', icon: Palette },
  { label: 'PDF Compressor', path: '/pdf-compress', icon: FileText },
  { label: 'Bulk Image Downloader', path: '/bulk-downloader', icon: Package },
  { label: 'LinkedIn Text Formatter', path: '/linkedin-formatter', icon: Linkedin },
];

const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredTools = useMemo(() => {
    if (!searchQuery.trim()) return allTools;
    const q = searchQuery.toLowerCase();
    return allTools.filter(t => t.label.toLowerCase().includes(q));
  }, [searchQuery]);

  useEffect(() => {
    if (searchOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [searchOpen]);

  const handleToolClick = (path: string) => {
    setSearchOpen(false);
    setSearchQuery('');
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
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
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            aria-label="Search"
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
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

      {/* Search Dropdown */}
      {searchOpen && (
        <div className="border-t border-border bg-background animate-fade-in">
          <div className="container max-w-6xl mx-auto px-4 py-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search tools..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-secondary border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
              />
            </div>

            {/* Search Results */}
            <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredTools.length > 0 ? (
                filteredTools.map(tool => (
                  <button
                    key={tool.path}
                    onClick={() => handleToolClick(tool.path)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                  >
                    <tool.icon className="w-4 h-4 text-primary shrink-0" />
                    {tool.label}
                  </button>
                ))
              ) : (
                <p className="text-sm text-muted-foreground col-span-full py-2">No tools found for "{searchQuery}"</p>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
