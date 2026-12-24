/** Every extension that is switched on. Add yours here. */
import type { Extension } from "../extend";
import { accessibility } from "./accessibility";
import { sites } from "./sites";

export const extensions: Extension[] = [sites, accessibility];
