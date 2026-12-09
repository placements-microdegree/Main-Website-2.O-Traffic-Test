// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// public/7th-anniversary-sale/ is a plain HTML page. Netlify serves it at /7th-anniversary-sale (see public/_redirects),
// but the dev server only knows the full /index.html address, so rewrite it locally.
const saleDevRoute = {
	name: 'sale-dev-route',
	/** @param {import('vite').ViteDevServer} server */
	configureServer(server) {
		server.middlewares.use((req, _res, next) => {
			req.url = req.url?.replace(/^\/7th-anniversary-sale\/?(?=\?|$)/, '/7th-anniversary-sale/index.html');
			next();
		});
	},
};

// https://astro.build/config
export default defineConfig({
	// Only the whiteboard page uses React
	integrations: [react()],
	vite: {
		plugins: [saleDevRoute],
		// /blog is reverse-proxied to the separate blog app by public/_redirects on Netlify; mirror it for `astro dev`.
		server: {
			proxy: {
				'^/blog(/|$)': {
					target: 'https://main-website-blog.pages.dev',
					changeOrigin: true,
					// Pages answers /blog with a 308 to /blog/, so go straight to /blog/ (same as _redirects).
					rewrite: (path) => path.replace(/^\/blog(?=\?|$)/, '/blog/'),
				},
			},
		},
	},
	// Hides the Astro dev toolbar that floats at the bottom of the page in `npm run dev`
	devToolbar: { enabled: false },
	// Inline the stylesheet so it doesn't block first paint with an extra request
	build: { inlineStylesheets: 'always' },
});
