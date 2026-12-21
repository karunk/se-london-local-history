// Historic map layers, all from the National Library of Scotland (NLS).
// Tiles verified over Deptford, Greenwich, Lewisham, Brockley and St Johns on 2026-12-21.
// NLS lists these georeferenced layers as re-usable under CC-BY, with credit to NLS.
// Layer index: https://maps.nls.uk/guides/georeferencing/layers-list/
// Viewer to compare layers: https://maps.nls.uk/geo/explore/
//
// Layers with 'annotation' are NLS sheet scans we georeferenced ourselves
// (see data/georef/sheets.json); they are drawn with the Allmaps Leaflet plugin.
//
// maxNativeZoom is the deepest zoom NLS serves for the layer; Leaflet enlarges tiles beyond that.

window.NLS_ATTRIBUTION =
  'Historic map: <a href="https://maps.nls.uk/">Reproduced with the permission of the National Library of Scotland</a> (CC-BY)';

window.HISTORIC_LAYERS = [
  {
    id: "os-1850",
    label: "1848–1851",
    title: "OS London, 1:5,280 (five feet to the mile), surveyed 1848–51",
    url: "https://mapseries-tilesets.s3.amazonaws.com/os/town-england/London-5280/{z}/{x}/{y}.png",
    maxNativeZoom: 18,
  },
  {
    id: "os-1870",
    label: "1862–1874",
    title: "OS London Town Plan, 1:1,056, surveyed 1862–74 (gaps, e.g. central Lewisham)",
    url: "https://mapseries-tilesets.s3.amazonaws.com/os/town-england/London-1870s/{z}/{x}/{y}.png",
    maxNativeZoom: 20,
  },
  {
    id: "os-1890",
    label: "1893–1895",
    title: "OS London Town Plan, 1:1,056, surveyed 1893–95",
    url: "https://mapseries-tilesets.s3.amazonaws.com/london_1890s/{z}/{x}/{y}.png",
    maxNativeZoom: 20,
  },
  {
    id: "os-1914",
    label: "1914",
    title: "OS 25 inch London, revised 1914, published 1916 (sheets stitched for this site)",
    annotation: "data/georef/os-1914.json",
  },
  {
    id: "os-1938",
    label: "1938",
    title: "OS six inch London, 1913–14 revision with additions in 1938, published c.1946 (sheets stitched for this site)",
    annotation: "data/georef/os-1938.json",
  },
  {
    id: "os-1950",
    label: "1947–1964",
    title: "OS National Grid, 1:1,250 / 1:2,500, 1947–64 (the nearest layer to 1955)",
    url: "https://mapseries-tilesets.s3.amazonaws.com/london_1940s/{z}/{x}/{y}.png",
    maxNativeZoom: 19,
  },
];
