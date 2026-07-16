import { useLocation } from "react-router-dom";
import { Helmet } from 'react-helmet-async';
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <Helmet>
        <title>Page Not Found | Image Size Savior</title>
        <meta name="description" content="The page you're looking for doesn't exist or has moved. Return to our free online image, PDF and video tools." />
        <link rel="canonical" href="https://image-size-pro.lovable.app" />
        <meta property="og:title" content="Page Not Found | Image Size Savior" />
        <meta property="og:description" content="The page you're looking for doesn't exist or has moved. Return to our free online image, PDF and video tools." />
        <meta property="og:url" content="https://image-size-pro.lovable.app" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Page Not Found | Image Size Savior" />
        <meta name="twitter:description" content="The page you're looking for doesn't exist or has moved. Return to our free online image, PDF and video tools." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold">404</h1>
        <p className="mb-4 text-xl text-muted-foreground">Oops! Page not found</p>
        <a href="/" className="text-primary underline hover:text-primary/90">
          Return to Home
        </a>
      </div>
    </div>
  );
};

export default NotFound;
