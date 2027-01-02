self.onmessage = async (event: MessageEvent) => {
  if (event.data?.type !== 'INIT') return

  try {
    const res = await fetch('/data/streams.json')
    if (!res.ok) throw new Error(`Failed to load streams (${res.status})`)
    const streams = await res.json()

    self.postMessage({
      type: 'READY',
      payload: { streams }
    })
  } catch (error) {
    self.postMessage({
      type: 'ERROR',
      payload: {
        message: error instanceof Error ? error.message : String(error)
      }
    })
  }
}
