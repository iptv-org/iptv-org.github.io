import adapter from '@sveltejs/adapter-static'

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter: adapter({
      pages: 'build',
      assets: 'build',
      precompress: false,
      strict: true
    }),
    serviceWorker: {
      files: filename =>
        !/\.DS_Store/.test(filename) &&
        !filename.startsWith('data/channels/') &&
        !filename.startsWith('data/streams.') &&
        // cached by the service worker on first use instead
        filename !== 'data/searchable.json' &&
        (!filename.startsWith('data/locales/') ||
          filename === 'data/locales/en.json' ||
          filename === 'data/locales/manifest.json' ||
          filename === 'data/locales/locations.json')
    }
  }
}

export default config
