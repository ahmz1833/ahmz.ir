import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Custom plugin to handle HTTP redirects
const redirectPlugin = () => {
  return {
    name: 'redirect-plugin',
    configureServer(server: any) {
      server.middlewares.use('/redirect', (req: any, res: any) => {
        // Check if it's a search engine bot
        const userAgent = req.headers['user-agent'] || '';
        const isBot = /bot|crawler|spider|crawling|googlebot|bingbot|slurp|duckduckbot/i.test(userAgent);
        
        if (isBot) {
          // Serve basic HTML content for search engine bots
          const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Redirect to Flag - ahmz.ir</title>
    <meta name="description" content="Redirect page to flag endpoint at 127.0.0.1:3333/flag">
    <meta name="keywords" content="ahmz.ir, redirect, flag, endpoint">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="https://ahmz.ir/redirect">
</head>
<body>
    <h1>Redirect to Flag Endpoint</h1>
    <p>This page redirects to <a href="http://127.0.0.1:3333/flag">http://127.0.0.1:3333/flag</a></p>
    <p>Target: <code>127.0.0.1:3333/flag</code></p>
</body>
</html>`;
          
          res.writeHead(200, {
            'Content-Type': 'text/html',
            'Cache-Control': 'public, max-age=3600'
          });
          res.end(htmlContent);
        } else {
          // Perform HTTP redirect for regular users
          res.writeHead(302, {
            'Location': 'http://127.0.0.1:3333/flag',
            'Cache-Control': 'no-cache'
          });
          res.end();
        }
      });
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), redirectPlugin()],
})
