import { build, files, version } from '$service-worker'

const ASSETS_CACHE_KEY = `assets_${version}`
const OFFLINE_CACHE_KEY = `offline_${version}`
// not versioned, so that offline search survives a new deploy
const SEARCH_CACHE_KEY = 'search'
const SEARCH_DATA_PATH = '/data/searchable.json'

// which static files are included is configured in svelte.config.js
const assetsToCache = [...build, ...files]
const assetsMap = new Set(assetsToCache)

self.addEventListener('install', event => {
	event.waitUntil(
		caches
			.open(ASSETS_CACHE_KEY)
			.then(cache => cache.addAll(assetsToCache))
			.then(() => {
				self.skipWaiting()
			})
	)
})

self.addEventListener('activate', event => {
	event.waitUntil(
		caches
			.keys()
			.then(async keys => {
				for (const key of keys) {
					if (key !== ASSETS_CACHE_KEY && key !== SEARCH_CACHE_KEY) await caches.delete(key)
				}

				self.clients.claim()
			})
			.catch(console.error)
	)
})

async function fetchAndCache(request) {
	const isSearchData = new URL(request.url).pathname === SEARCH_DATA_PATH
	const cache = await caches.open(isSearchData ? SEARCH_CACHE_KEY : OFFLINE_CACHE_KEY)

	try {
		const response = await fetch(request)
		if (response.ok) cache.put(request, response.clone()).catch(console.error)
		return response
	} catch (err) {
		const response = await cache.match(request)
		if (response) return response

		throw err
	}
}

self.addEventListener('fetch', event => {
	if (event.request.method !== 'GET' || event.request.headers.has('range')) return

	const url = new URL(event.request.url)

	const isHttp = url.protocol.startsWith('http')
	const isSameOrigin = url.host === self.location.host
	const isStaticAsset = isSameOrigin && assetsMap.has(url.pathname)
	const skipBecauseUncached = event.request.cache === 'only-if-cached' && !isStaticAsset
	if (isHttp && isSameOrigin && !skipBecauseUncached) {
		event.respondWith(
			(async () => {
				const cachedAsset = isStaticAsset && (await caches.match(event.request))

				return cachedAsset || fetchAndCache(event.request)
			})()
		)
	}
})
