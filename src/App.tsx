import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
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
          <Route path="/more-tools" element={<MoreTools />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
