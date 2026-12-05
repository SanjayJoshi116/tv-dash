// A stand-in for the browser's FileSystemObserver (utils/fileObserver.ts): stub it with
// vi.stubGlobal('FileSystemObserver', fake.FileSystemObserver); fire() delivers a 'modified'
// record to every live observer; `refuse` makes observe() reject (no permission / not a real file)
export function fakeFileObserver({ refuse = false }: { refuse?: boolean } = {}) {
  const live = new Set<FakeObserver>()
  let disconnects = 0

  class FakeObserver {
    handles: FileSystemFileHandle[] = []
    private callback: (records: { type: string }[], observer: unknown) => void
    constructor(callback: (records: { type: string }[], observer: unknown) => void) {
      this.callback = callback
    }
    observe(handle: FileSystemFileHandle): Promise<void> {
      if (refuse) return Promise.reject(new DOMException('refused', 'NotAllowedError'))
      this.handles.push(handle)
      live.add(this)
      return Promise.resolve()
    }
    disconnect() {
      disconnects++
      live.delete(this)
      this.handles = []
    }
    deliver() {
      this.callback([{ type: 'modified' }], this)
    }
  }

  return {
    FileSystemObserver: FakeObserver,
    fire: () => [...live].forEach((o) => o.deliver()),
    // The handles observed right now
    observed: () => [...live].flatMap((o) => o.handles),
    disconnects: () => disconnects,
  }
}
