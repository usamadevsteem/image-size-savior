import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import Index from "./pages/Index";
import About from "./pages/About";
import Converter from "./pages/Converter";
import MoreTools from "./pages/MoreTools";
import BgRemover from "./pages/BgRemover";
import Resizer from "./pages/Resizer";
import CropperPage from "./pages/Cropper";
import PaletteExtractor from "./pages/PaletteExtractor";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import PdfCompress from "./pages/PdfCompress";
import BulkDownloader from "./pages/BulkDownloader";
import LinkedInFormatter from "./pages/LinkedInFormatter";
import Mp4ToMp3 from "./pages/Mp4ToMp3";
import WatermarkRemover from "./pages/WatermarkRemover";
import VideoCompressor from "./pages/VideoCompressor";
import ImageToText from "./pages/ImageToText";
import ScreenshotGenerator from "./pages/ScreenshotGenerator";
import ImageSpeedAnalyzer from "./pages/ImageSpeedAnalyzer";
import ImageCompressor from "./pages/ImageCompressor";
import WordCounter from "./pages/WordCounter";
import JpgToPdf from "./pages/JpgToPdf";
import PngToPdf from "./pages/PngToPdf";
import PdfToJpg from "./pages/PdfToJpg";
import PdfToPng from "./pages/PdfToPng";
import SpeechEnhancer from "./pages/SpeechEnhancer";
import VideoScreenshot from "./pages/VideoScreenshot";
import AccountAgeChecker from "./pages/AccountAgeChecker";
import DomainRating from "./pages/DomainRating";
import QrScanner from "./pages/QrScanner";
import QrGenerator from "./pages/QrGenerator";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/about" element={<About />} />
            <Route path="/converter" element={<Converter />} />
            <Route path="/background-remover" element={<BgRemover />} />
            <Route path="/image-resizer" element={<Resizer />} />
            <Route path="/image-cropper" element={<CropperPage />} />
            <Route path="/color-palette" element={<PaletteExtractor />} />
            <Route path="/pdf-compress" element={<PdfCompress />} />
            <Route path="/bulk-downloader" element={<BulkDownloader />} />
            <Route path="/linkedin-formatter" element={<LinkedInFormatter />} />
            <Route path="/mp4-to-mp3" element={<Mp4ToMp3 />} />
            <Route path="/watermark-remover" element={<WatermarkRemover />} />
            <Route path="/more-tools" element={<MoreTools />} />
            <Route path="/video-compressor" element={<VideoCompressor />} />
            <Route path="/image-to-text" element={<ImageToText />} />
            <Route path="/website-screenshot" element={<ScreenshotGenerator />} />
            <Route path="/image-speed-analyzer" element={<ImageSpeedAnalyzer />} />
            <Route path="/image-compressor" element={<ImageCompressor />} />
            <Route path="/word-counter" element={<WordCounter />} />
            <Route path="/jpg-to-pdf" element={<JpgToPdf />} />
            <Route path="/png-to-pdf" element={<PngToPdf />} />
            <Route path="/pdf-to-jpg" element={<PdfToJpg />} />
            <Route path="/pdf-to-png" element={<PdfToPng />} />
            <Route path="/speech-enhancer" element={<SpeechEnhancer />} />
            <Route path="/video-screenshot" element={<VideoScreenshot />} />
            <Route path="/account-age-checker" element={<AccountAgeChecker />} />
            <Route path="/domain-rating" element={<DomainRating />} />
            <Route path="/qr-scanner" element={<QrScanner />} />
            <Route path="/scan" element={<QrScanner />} />
            <Route path="/generate-qr" element={<QrGenerator />} />
            <Route path="/qr-generator" element={<QrGenerator />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
