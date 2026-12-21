// Loads Leaflet and the Allmaps plugin as ES modules (see the import map in
// index.html), exposes them as globals, then starts the map.
import * as L from "leaflet";
import { WarpedMapLayer } from "@allmaps/leaflet";

window.L = L;
window.WarpedMapLayer = WarpedMapLayer;

await import("./layers.js");
await import("./app.js");
