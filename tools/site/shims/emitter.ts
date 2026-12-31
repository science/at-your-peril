/** The little of an event emitter that the server and its sockets use. */
export class Emitter {
  private on_: Record<string, ((...a: never[]) => void)[]> = {};
  on(ev: string, f: (...a: never[]) => void): this { (this.on_[ev] ??= []).push(f); return this; }
  once(ev: string, f: (...a: never[]) => void): this { return this.on(ev, f); }
  emit(ev: string, ...a: unknown[]): void { for (const f of this.on_[ev] ?? []) (f as (...a: unknown[]) => void)(...a); }
  setEncoding(): void {}
}
