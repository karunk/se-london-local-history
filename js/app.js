// SE London Local History: map page.
// Loads data/entries.json (built from data/entries/*.json by scripts/build_index.py)
// and shows one pin per entry.

(function () {
  "use strict";

  const CENTRE = [51.4705, -0.0255]; // between Deptford, Lewisham, Greenwich, Brockley and St Johns
  const map = L.map("map", { zoomControl: true, maxZoom: 20 }).setView(CENTRE, 14);

  const modern = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  // ---- Historic layers ----------------------------------------------------
  let historic = null;
  const opacityInput = document.getElementById("opacity");
  const options = document.getElementById("era-options");

  function setEra(id) {
    if (historic) map.removeLayer(historic);
    historic = null;
    const def = HISTORIC_LAYERS.find((l) => l.id === id);
    if (def && def.annotation) {
      // Sheet scans we georeferenced ourselves, drawn by the Allmaps plugin.
      historic = new WarpedMapLayer(new URL(def.annotation, location.href).href, {
        opacity: Number(opacityInput.value),
      });
      historic.getAttribution = () => NLS_ATTRIBUTION + " · " + escapeHtml(def.title) + " · georeferenced with <a href=\"https://allmaps.org/\">Allmaps</a>";
      historic.addTo(map);
    } else if (def) {
      historic = L.tileLayer(def.url, {
        maxZoom: 20,
        maxNativeZoom: def.maxNativeZoom,
        opacity: Number(opacityInput.value),
        attribution: NLS_ATTRIBUTION + " · " + escapeHtml(def.title),
      }).addTo(map);
    }
    const params = new URLSearchParams(location.hash.slice(1));
    if (def) params.set("era", id); else params.delete("era");
    history.replaceState(null, "", "#" + params.toString());
  }

  function addOption(id, label, title) {
    const wrap = document.createElement("label");
    wrap.title = title;
    wrap.innerHTML = `<input type="radio" name="era" value="${id}"> <span>${escapeHtml(label)}</span>`;
    wrap.querySelector("input").addEventListener("change", () => setEra(id));
    options.appendChild(wrap);
  }
  addOption("today", "Today", "Modern map only");
  HISTORIC_LAYERS.forEach((l) => addOption(l.id, l.label, l.title));

  opacityInput.addEventListener("input", () => historic && historic.setOpacity(Number(opacityInput.value)));

  const eraPanel = document.getElementById("era-panel");
  L.DomEvent.disableClickPropagation(eraPanel);
  L.DomEvent.disableScrollPropagation(eraPanel);

  const startEra = new URLSearchParams(location.hash.slice(1)).get("era") || "today";
  const startInput = options.querySelector(`input[value="${startEra}"]`) || options.querySelector("input");
  startInput.checked = true;
  setEra(startInput.value);

  // ---- Entries ------------------------------------------------------------
  const CONF = { Confirmed: "confirmed", Likely: "likely", Lore: "lore" };

  function badge(c) {
    const cls = CONF[c] || "lore";
    return `<span class="badge ${cls}">${escapeHtml(c || "Unrated")}</span>`;
  }

  function popupHtml(e) {
    // Timeline items cite a source by its number in the list (1 = first).
    const nSources = (e.sources || []).length;
    const ref = (n) => (Number.isInteger(n) && n >= 1 && n <= nSources ? `<sup><a href="#" data-src="src-${e.id}-${n}">[${n}]</a></sup>` : "");

    const images = (e.images || [])
      .filter((im) => im.publish !== false)
      .map((im) => `<figure><img src="${escapeAttr(String(im.file || "").replace(/^\/+/, ""))}" alt="${escapeAttr(im.caption || e.title)}">
        <figcaption>${escapeHtml(im.caption || "")}${im.date ? " (" + escapeHtml(im.date) + ")" : ""}
        <span class="rights">${escapeHtml(im.credit || im.rights || "")}</span></figcaption></figure>`)
      .join("");

    const timeline = (e.timeline || [])
      .map((t) => `<li><time>${escapeHtml(String(t.date).replace("/", "–"))}</time> ${escapeHtml(t.event)} ${ref(t.source)} ${badge(t.confidence)}</li>`)
      .join("");

    const srcList = (e.sources || [])
      .map((s, i) => `<li id="src-${e.id}-${i + 1}">${escapeHtml(s.citation)}${s.url ? ` <a href="${escapeAttr(s.url)}" target="_blank" rel="noopener">link</a>` : ""}${s.accessed ? ` (accessed ${escapeHtml(s.accessed)})` : ""}</li>`)
      .join("");

    const questions = (e.open_questions || []).map((q) => `<li>${escapeHtml(q)}</li>`).join("");

    return `<article class="entry">
      <p class="area">${escapeHtml(e.area || "")}${e.place ? " · " + escapeHtml(e.place) : ""}</p>
      <h2>${escapeHtml(e.title)}</h2>
      ${images}
      ${e.date || e.confidence ? `<p class="meta">${e.date ? `<time>${escapeHtml(String(e.date).replace("/", "–"))}</time> ` : ""}${e.confidence ? badge(e.confidence) : ""}</p>` : ""}
      <p>${escapeHtml(e.summary || "")}</p>
      ${timeline ? `<h3>Timeline</h3><ol class="timeline">${timeline}</ol>` : ""}
      ${questions ? `<h3>Open questions</h3><ul>${questions}</ul>` : ""}
      ${srcList ? `<h3>Sources</h3><ol class="sources">${srcList}</ol>` : ""}
    </article>`;
  }

  // Pin details open in a side panel (a bottom sheet on phones) rather than a
  // map pop-up, so long entries can always be scrolled and never get cut off.
  const panel = document.getElementById("details");
  const panelBody = panel.querySelector(".details-body");
  let selected = null;

  function setPinInUrl(id) {
    const p = new URLSearchParams(location.hash.slice(1));
    if (id) p.set("pin", id); else p.delete("pin");
    history.replaceState(null, "", "#" + p.toString());
  }

  function openEntry(e, marker, { jump = false } = {}) {
    panelBody.innerHTML = popupHtml(e);
    panelBody.scrollTop = 0;
    panel.hidden = false;
    if (selected) selected.getElement()?.classList.remove("selected");
    selected = marker;
    marker.getElement()?.classList.add("selected");
    setPinInUrl(e.id);
    // Keep the pin visible beside the panel (or above it on phones).
    const wide = window.matchMedia("(min-width: 701px)").matches;
    if (jump) {
      // Opened from a link: centre the pin in the part of the map the panel leaves free.
      const z = Math.max(map.getZoom() || 0, 16);
      const shift = wide ? L.point(-panel.offsetWidth / 2, 0) : L.point(0, panel.offsetHeight / 2);
      map.setView(map.unproject(map.project(marker.getLatLng(), z).add(shift), z), z, { animate: false });
      return;
    }
    map.panInside(marker.getLatLng(), wide
      ? { paddingTopLeft: [panel.offsetWidth + 40, 40], paddingBottomRight: [230, 40] }
      : { paddingTopLeft: [20, 80], paddingBottomRight: [20, panel.offsetHeight + 40] });
  }

  function closeEntry() {
    panel.hidden = true;
    if (selected) selected.getElement()?.classList.remove("selected");
    selected = null;
    setPinInUrl(null);
  }

  panel.querySelector(".details-close").addEventListener("click", closeEntry);
  // Tapping the map away from a pin also closes the panel.
  map.on("click", () => { if (!panel.hidden) closeEntry(); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !panel.hidden) closeEntry(); });
  panelBody.addEventListener("click", (ev) => {
    const a = ev.target.closest("a[data-src]");
    if (!a) return;
    ev.preventDefault();
    document.getElementById(a.dataset.src)?.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  L.DomEvent.disableClickPropagation(panel);
  L.DomEvent.disableScrollPropagation(panel);

  fetch("data/entries.json", { cache: "no-cache" }) // always check for new pins
    .then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then((entries) => {
      const markers = {};
      entries.forEach((e) => {
        const m = L.marker([e.lat, e.lon], { title: e.title, alt: e.title }).addTo(map);
        m.on("click", () => openEntry(e, m));
        markers[e.id] = { m, e };
      });
      const pin = new URLSearchParams(location.hash.slice(1)).get("pin");
      if (pin && markers[pin]) {
        // Wait for the study area (which sets the view limits) so nothing moves the map afterwards.
        areaReady.finally(() => openEntry(markers[pin].e, markers[pin].m, { jump: true }));
      }
    })
    .catch((err) => console.error("Could not load entries:", err));

  // ---- Study area: spotlight, view lock and "back to area" -----------------
  // data/study-area.geojson outlines the five areas. Everything outside is
  // greyed out, and the map can't be panned or zoomed far away from it.
  map.createPane("spotlight");
  map.getPane("spotlight").style.zIndex = 450; // above map layers, below pins and pop-ups
  map.getPane("spotlight").style.pointerEvents = "none";

  const areaReady = fetch("data/study-area.geojson")
    .then((r) => r.json())
    .then((geo) => {
      const rings = geo.features
        .filter((f) => f.geometry.type === "Polygon")
        .map((f) => f.geometry.coordinates[0].map(([lon, lat]) => [lat, lon]));
      const world = [[85, -180], [85, 180], [-85, 180], [-85, -180]];
      L.polygon([world, ...rings], {
        pane: "spotlight", interactive: false, stroke: false,
        fillColor: "#3b342c", fillOpacity: 0.55,
      }).addTo(map);
      const outline = L.polygon(rings, {
        pane: "spotlight", interactive: false, fill: false,
        color: "#7a2e1d", weight: 2.5, dashArray: "8 6",
      }).addTo(map);

      const area = outline.getBounds();
      const home = () => map.flyToBounds(area, { padding: [20, 20], duration: 0.8 });
      map.setMinZoom(Math.max(map.getBoundsZoom(area) - 1, 12));
      map.setMaxBounds(area.pad(0.35));
      map.options.maxBoundsViscosity = 0.9;
      if (!new URLSearchParams(location.hash.slice(1)).get("pin")) map.fitBounds(area, { padding: [20, 20] });

      const HomeControl = L.Control.extend({
        options: { position: "topleft" },
        onAdd() {
          const btn = L.DomUtil.create("button", "home-button leaflet-bar");
          btn.type = "button";
          btn.title = "Back to the study area";
          btn.setAttribute("aria-label", "Back to the study area");
          btn.textContent = "⌂";
          L.DomEvent.disableClickPropagation(btn);
          L.DomEvent.on(btn, "click", home);
          return btn;
        },
      });
      new HomeControl().addTo(map);
    })
    .catch((err) => console.error("Could not load study area:", err));

  // ---- Coordinates helper (for adding pins) --------------------------------
  // Right-click (or long-press on a phone) shows the latitude and longitude
  // to paste into the editor.
  // "Add a pin here" opens the editor's new-pin form with lat/lon filled in
  // (Sveltia reads field values from the query string of a #/collections/<name>/new link).
  // Only shown to editors: on localhost, or once this browser has signed in at /admin.
  function canEdit() {
    if (["localhost", "127.0.0.1"].includes(location.hostname)) return true;
    try {
      return !!localStorage.getItem("sveltia-cms.user");
    } catch {
      return false;
    }
  }

  map.on("contextmenu", (ev) => {
    const lat = ev.latlng.lat.toFixed(5);
    const lon = ev.latlng.lng.toFixed(5);
    L.popup()
      .setLatLng(ev.latlng)
      .setContent(
        `<div class="coords">Latitude <code>${lat}</code><br>Longitude <code>${lon}</code>` +
          (canEdit()
            ? `<br><a class="add-pin" href="admin/#/collections/pins/new?lat=${lat}&lon=${lon}" target="_blank" rel="noopener">+ Add a pin here</a>`
            : "") +
          `</div>`
      )
      .openOn(map);
  });

  // ---- Welcome dialog -----------------------------------------------------
  const dlg = document.getElementById("welcome");
  document.getElementById("close-welcome").addEventListener("click", () => dlg.close());
  document.getElementById("open-welcome").addEventListener("click", () => dlg.showModal());
  if (!new URLSearchParams(location.hash.slice(1)).get("pin")) dlg.showModal();

  // ---- helpers --------------------------------------------------------------
  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function escapeAttr(s) {
    return escapeHtml(s);
  }
})();
