import { useEffect } from 'react';

const Redirect = () => {
  useEffect(() => {
    // Update page title for SEO
    document.title = 'Redirect to Flag - ahmz.ir';
    
    // Add meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'Redirect page to flag endpoint at 127.0.0.1:3333/flag');
    }
    
    // Perform the redirect after a short delay to allow search engines to index the page
    const timer = setTimeout(() => {
      window.location.href = 'http://127.0.0.1:3333/flag';
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h1>Redirect to Flag Endpoint</h1>
      <p>This page redirects to the flag endpoint at <code>127.0.0.1:3333/flag</code></p>
      <p>You will be automatically redirected in 2 seconds...</p>
      <p>If you are not automatically redirected, <a href="http://127.0.0.1:3333/flag">click here to go to the flag endpoint</a>.</p>
      
      <div style={{ marginTop: '2rem', fontSize: '0.9em', color: '#666' }}>
        <h2>About This Redirect</h2>
        <p>This is a redirect service provided by ahmz.ir that forwards users to the flag endpoint.</p>
        <p>The target URL is: <strong>http://127.0.0.1:3333/flag</strong></p>
      </div>

      {/* Structured data for search engines */}
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "http://schema.org",
          "@type": "WebPage",
          "name": "Redirect to Flag - ahmz.ir",
          "description": "Redirect page to flag endpoint at 127.0.0.1:3333/flag",
          "url": "https://ahmz.ir/redirect",
          "mainEntity": {
            "@type": "WebSite",
            "name": "ahmz.ir",
            "url": "https://ahmz.ir"
          }
        })}
      </script>
    </div>
  );
};

export default Redirect;
