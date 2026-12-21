// Historic map layers, all from the National Library of Scotland (NLS).
// Tiles verified over Deptford, Greenwich, Lewisham, Brockley and St Johns on 2026-12-21.
// NLS lists these georeferenced layers as re-usable under CC-BY, with credit to NLS.
// Layer index: https://maps.nls.uk/guides/georeferencing/layers-list/
// Viewer to compare layers: https://maps.nls.uk/geo/explore/
//
// maxNativeZoom is the deepest zoom NLS serves for the layer; Leaflet enlarges tiles beyond that.

const NLS_ATTRIBUTION =
  'Historic map: <a href="https://maps.nls.uk/">Reproduced with the permission of the National Library of Scotland</a> (CC-BY)';

const HISTORIC_LAYERS = [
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
    id: "os-1900",
    label: "1888–1913",
    title: "OS Six Inch (1:10,560), 2nd edition and revisions, 1888–1913",
    url: "https://mapseries-tilesets.s3.amazonaws.com/os/6inchsecond/{z}/{x}/{y}.png",
    maxNativeZoom: 17,
  },
  {
    id: "os-1950",
    label: "1947–1964",
    title: "OS National Grid, 1:1,250 / 1:2,500, 1947–64 (the nearest layer to 1955)",
    url: "https://mapseries-tilesets.s3.amazonaws.com/london_1940s/{z}/{x}/{y}.png",
    maxNativeZoom: 19,
  },
];
