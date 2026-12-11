import raw from "../data/catalog.json"
import type { Payload } from "./types"

/* The payload is generated at build time by build_catalog.py straight from
   formalization.yaml, so the page cannot drift from the catalog. */
export const DATA = raw as unknown as Payload
