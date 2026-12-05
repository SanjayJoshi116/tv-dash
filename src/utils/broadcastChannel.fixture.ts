// An in-process BroadcastChannel: every live instance with the same name gets the others' messages
// (synchronously — not its own, like the real one). Stub it with
// vi.stubGlobal('BroadcastChannel', FakeChannel); FakeChannel.reset() between tests.
export class FakeChannel {
  static all = new Set<FakeChannel>()
  static reset() {
    FakeChannel.all.clear()
  }
  readonly name: string
  onmessage: ((e: MessageEvent) => void) | null = null
  constructor(name: string) {
    this.name = name
    FakeChannel.all.add(this)
  }
  postMessage(data: unknown) {
    for (const c of FakeChannel.all)
      if (c !== this && c.name === this.name) c.onmessage?.({ data } as MessageEvent)
  }
  close() {
    FakeChannel.all.delete(this)
  }
}
