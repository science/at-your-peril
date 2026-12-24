/** Every scene that the lightbox can play (docs/design/the-lightbox.md): a new one is written beside these, and added here. */
import type { Book } from "../lightbox.ts";
import { flagship } from "./flagship.ts";

export const BOOKS: Readonly<Record<string, Book>> = { flagship };
