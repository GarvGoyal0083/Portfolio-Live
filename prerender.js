import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

/**
 * A small Vite plugin that runs during "npm run build".
 *
 * Normally index.html is empty and React fills it, so visitors wait for the JavaScript before
 * they see anything. This plugin runs <App /> once on your computer and saves the finished text
 * in index.html. It also puts the CSS directly into the page. Then the text shows immediately,
 * and React takes over as soon as it has loaded.
 */
export default function prerender() {
  return {
    name: 'prerender',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_, bundle) {
      const page = bundle['index.html'];

      const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
      try {
        const { default: App } = await server.ssrLoadModule('/src/App.jsx');
        page.source = page.source.replace(
          '<div id="root"></div>',
          () => `<div id="root">${renderToString(createElement(App))}</div>`
        );
      } finally {
        await server.close();
      }

      for (const [name, file] of Object.entries(bundle)) {
        const link = new RegExp(`<link[^>]*href="/${name}"[^>]*>`);
        if (name.endsWith('.css') && link.test(page.source)) {
          page.source = page.source.replace(link, () => `<style>${file.source}</style>`);
          delete bundle[name];
        }
      }
    },
  };
}
