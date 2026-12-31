/** Every scene that the lightbox can play (docs/design/the-lightbox.md): a new one is written beside these, and added here. */
import type { Book } from "../lightbox.ts";
import { castle } from "./castle.ts";
import { council } from "./council.ts";
import { flagship } from "./flagship.ts";
import { gorey } from "./gorey.ts";
import { hurt } from "./hurt.ts";
import { passengers } from "./passengers.ts";

export const BOOKS: Readonly<Record<string, Book>> = { flagship, castle, passengers, council, hurt, gorey };
