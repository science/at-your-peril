/** node:readline: the terminal nobody has. A line may still be typed at it, by message. */
import { Emitter } from "./emitter.ts";
class Interface extends Emitter { setPrompt(): void {} prompt(): void {} close(): void { this.emit("close"); } }
export let terminal: Interface | null = null;
export const createInterface = (): Interface => (terminal = new Interface());
export default { createInterface };
