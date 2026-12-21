// SE London Local History: map page.
// Loads data/entries.json (built from data/entries/*.json by scripts/build_index.py)
// and shows one pin per entry.

(function () {
  "use strict";

  const CENTRE = [51.4705, -0.0255]; // between Deptford, Lewisham, Greenwich, Brockley and St Johns
  const map = L.map("map", { zoomControl: false, maxZoom: 20 }).setView(CENTRE, 14);
  L.control.zoom({ position: "topright" }).addTo(map);

  // Today's map: OpenStreetMap, toned down in CSS (.basemap) so the pins and
  // historic layers stand out.
  const modern = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 20,
    maxNativeZoom: 19,
    className: "basemap",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  // ---- Historic layers ----------------------------------------------------
  let historic = null;
  let eraReady = false; // scroll the year strip instantly on load, smoothly afterwards
  const opacityInput = document.getElementById("opacity");
  const options = document.getElementById("era-options");
  const eraPanel = document.getElementById("era-panel");
  const eraCaption = document.getElementById("era-caption");

  function setEra(id) {
    if (historic) map.removeLayer(historic);
    historic = null;
    const def = HISTORIC_LAYERS.find((l) => l.id === id);
    if (def && def.annotation) {
      // Sheet scans we georeferenced ourselves, drawn by the Allmaps plugin.
      historic = new WarpedMapLayer(new URL(def.annotation, location.href).href, {
        opacity: Number(opacityInput.value),
      });
      historic.getAttribution = () => NLS_ATTRIBUTION + " · georeferenced with <a href=\"https://allmaps.org/\">Allmaps</a>";
      historic.addTo(map);
    } else if (def) {
      historic = L.tileLayer(def.url, {
        maxZoom: 20,
        maxNativeZoom: def.maxNativeZoom,
        opacity: Number(opacityInput.value),
        attribution: NLS_ATTRIBUTION, // the layer's full title is shown under the year strip
      }).addTo(map);
    }
    options.querySelectorAll("button").forEach((b) => {
      const on = b.dataset.era === id;
      b.setAttribute("aria-checked", on);
      b.tabIndex = on ? 0 : -1;
      if (on) options.scrollTo({ left: b.offsetLeft - (options.clientWidth - b.offsetWidth) / 2, behavior: eraReady ? "smooth" : "instant" });
    });
    eraPanel.classList.toggle("is-today", !def);
    eraCaption.textContent = def ? def.title : "";
    requestAnimationFrame(fitAttribution);
    const params = new URLSearchParams(location.hash.slice(1));
    if (def) params.set("era", id); else params.delete("era");
    history.replaceState(null, "", "#" + params.toString());
  }

  // The year strip is a radio group of buttons (arrow keys move between years).
  function addOption(id, label, title) {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.dataset.era = id;
    b.title = title;
    b.textContent = label;
    b.addEventListener("click", () => setEra(id));
    options.appendChild(b);
  }
  addOption("today", "Today", "Today's map");
  HISTORIC_LAYERS.forEach((l) => addOption(l.id, l.label, l.title));
  options.addEventListener("keydown", (ev) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
    if (!step) return;
    ev.preventDefault();
    const btns = [...options.querySelectorAll("button")];
    const i = btns.findIndex((b) => b.getAttribute("aria-checked") === "true");
    const next = btns[(i + step + btns.length) % btns.length];
    setEra(next.dataset.era);
    next.focus();
  });

  opacityInput.addEventListener("input", () => historic && historic.setOpacity(Number(opacityInput.value)));

  L.DomEvent.disableClickPropagation(eraPanel);
  L.DomEvent.disableScrollPropagation(eraPanel);

  const startEra = new URLSearchParams(location.hash.slice(1)).get("era");
  setEra(HISTORIC_LAYERS.some((l) => l.id === startEra) ? startEra : "today");
  eraReady = true;

  // Keep the year strip just above the map credits, however many lines they wrap to.
  function fitAttribution() {
    const el = map.attributionControl.getContainer();
    document.documentElement.style.setProperty("--attr-h", el.offsetHeight + "px");
  }
  window.addEventListener("resize", fitAttribution);
  fitAttribution();

  // ---- Entries ------------------------------------------------------------
  const SV_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="3.6" r="2.1" fill="currentColor"/><path d="M5.6 7.2c0-.9.7-1.6 1.6-1.6h1.6c.9 0 1.6.7 1.6 1.6v3H9.3V14H6.7v-3.8H5.6z" fill="currentColor"/></svg>';
  const EDIT_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M10.8 2.4l2.8 2.8-7.9 7.9-3.4.6.6-3.4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const CONF = { Confirmed: "confirmed", Likely: "likely", Lore: "lore" };

  function badge(c) {
    const cls = CONF[c] || "lore";
    return `<span class="badge ${cls}">${escapeHtml(c || "Unrated")}</span>`;
  }

  function popupHtml(e) {
    // Timeline items cite a source by its number in the list (1 = first).
    const nSources = (e.sources || []).length;
    const ref = (n) => (Number.isInteger(n) && n >= 1 && n <= nSources ? `<sup><a href="#" data-src="src-${e.id}-${n}">[${n}]</a></sup>` : "");
    const range = (d) => escapeHtml(String(d).replace("/", "–"));

    const figure = (im) => `<figure><img src="${escapeAttr(String(im.file || "").replace(/^\/+/, ""))}" alt="${escapeAttr(im.caption || e.title)}">
        <figcaption>${escapeHtml(im.caption || "")}${im.date ? " (" + escapeHtml(im.date) + ")" : ""}
        ${im.credit || im.rights ? `<span class="credit">${escapeHtml(im.credit || im.rights)}</span>` : ""}</figcaption></figure>`;
    const imgs = (e.images || []).filter((im) => im.publish !== false && im.file);
    // The first photo becomes the card's header; any others sit in a gallery.
    const hero = imgs.length ? figure(imgs[0]).replace("<figure>", '<figure class="entry-hero">') : "";
    const gallery = imgs.slice(1).map(figure).join("");

    const timeline = (e.timeline || [])
      .map((t) => `<li class="${CONF[t.confidence] || ""}"><time>${range(t.date)}</time>${escapeHtml(t.event)} ${ref(t.source)} ${t.confidence ? badge(t.confidence) : ""}</li>`)
      .join("");

    const srcList = (e.sources || [])
      .map((s, i) => `<li id="src-${e.id}-${i + 1}">${escapeHtml(s.citation)}${s.url ? ` <a href="${escapeAttr(s.url)}" target="_blank" rel="noopener">View source ↗</a>` : ""}${s.accessed ? ` <span class="accessed">(accessed ${escapeHtml(s.accessed)})</span>` : ""}</li>`)
      .join("");

    const questions = (e.open_questions || []).map((q) => `<li>${escapeHtml(q)}</li>`).join("");

    return `<article class="entry">
      ${hero}
      <header class="entry-head">
        <p class="area">${escapeHtml(e.area || "")}${e.place ? ` <span class="place">· ${escapeHtml(e.place)}</span>` : ""}</p>
        <h2>${escapeHtml(e.title)}</h2>
        ${e.date || e.confidence ? `<p class="meta">${e.date ? `<time>${range(e.date)}</time>` : ""}${e.confidence ? badge(e.confidence) : ""}</p>` : ""}
        <p class="entry-actions"><a class="chip-link" href="${streetViewUrl(e.lat, e.lon)}" target="_blank" rel="noopener">${SV_ICON} Street View</a>${canEdit() ? ` <a class="chip-link edit-pin" href="admin/#/collections/pins/entries/${encodeURIComponent(e.id)}" target="_blank" rel="noopener">${EDIT_ICON} Edit this pin</a>` : ""}</p>
      </header>
      <div class="entry-main">
        <p class="summary">${escapeHtml(e.summary || "")}</p>
        ${timeline ? `<section><h3>Timeline</h3><ol class="timeline">${timeline}</ol></section>` : ""}
        ${gallery ? `<section class="gallery"><h3>Pictures</h3>${gallery}</section>` : ""}
        ${questions ? `<section><h3>Open questions</h3><ul class="questions">${questions}</ul></section>` : ""}
        ${srcList ? `<section><h3>Sources</h3><ol class="sources">${srcList}</ol></section>` : ""}
      </div>
    </article>`;
  }

  // Round pins, coloured by the entry's confidence.
  function pinIcon(e) {
    return L.divIcon({
      className: "pin " + (CONF[e.confidence] || ""),
      html: "<span></span>",
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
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
    panel.classList.remove("expanded");
    panel.style.transform = "";
    panel.hidden = false;
    document.body.classList.add("panel-open");
    if (selected) selected.getElement()?.classList.remove("selected");
    selected = marker;
    marker.getElement()?.classList.add("selected");
    setPinInUrl(e.id);
    // Keep the pin visible beside the panel (or above it on phones).
    const wide = window.matchMedia("(min-width: 721px)").matches;
    if (jump || !wide) {
      // Opened from a link: centre the pin in the part of the map the panel leaves free.
      // On phones the sheet covers the lower half, so always centre the pin above it.
      const z = Math.max(map.getZoom() || 0, jump ? 16 : 15);
      const shift = wide ? L.point(-panel.offsetWidth / 2, 0) : L.point(0, panel.offsetHeight / 2);
      map.setView(map.unproject(map.project(marker.getLatLng(), z).add(shift), z), z, { animate: !jump });
      return;
    }
    map.panInside(marker.getLatLng(), wide
      ? { paddingTopLeft: [panel.offsetWidth + 50, 60], paddingBottomRight: [70, 130] }
      : { paddingTopLeft: [30, 30], paddingBottomRight: [30, panel.offsetHeight + 30] });
  }

  function closeEntry() {
    panel.hidden = true;
    document.body.classList.remove("panel-open");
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
    const li = document.getElementById(a.dataset.src);
    if (!li) return;
    li.scrollIntoView({ behavior: "smooth", block: "center" });
    li.classList.add("flash");
    setTimeout(() => li.classList.remove("flash"), 1600);
  });

  // Phones: drag the sheet's handle up to expand it, down to shrink or close it.
  // A tap on the handle toggles between half and full height.
  const handle = panel.querySelector(".sheet-handle");
  let dragY = null;
  let dragDy = 0;
  handle.addEventListener("pointerdown", (ev) => {
    dragY = ev.clientY;
    dragDy = 0;
    handle.setPointerCapture(ev.pointerId);
    panel.classList.add("dragging");
  });
  handle.addEventListener("pointermove", (ev) => {
    if (dragY === null) return;
    dragDy = ev.clientY - dragY;
    panel.style.transform = dragDy > 0 ? `translateY(${dragDy}px)` : "";
  });
  const endDrag = () => {
    if (dragY === null) return;
    dragY = null;
    panel.classList.remove("dragging");
    panel.style.transform = "";
    const expanded = panel.classList.contains("expanded");
    if (Math.abs(dragDy) < 6) panel.classList.toggle("expanded");
    else if (dragDy < -40) panel.classList.add("expanded");
    else if (dragDy > 60 && expanded) panel.classList.remove("expanded");
    else if (dragDy > 60) closeEntry();
  };
  handle.addEventListener("pointerup", endDrag);
  handle.addEventListener("pointercancel", endDrag);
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
        const m = L.marker([e.lat, e.lon], { title: e.title, alt: e.title, icon: pinIcon(e), riseOnHover: true }).addTo(map);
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
        fillColor: "#2b251f", fillOpacity: 0.32,
      }).addTo(map);
      const outline = L.polygon(rings, {
        pane: "spotlight", interactive: false, fill: false,
        color: "#8a3320", weight: 2, opacity: 0.85, dashArray: "6 5",
      }).addTo(map);

      const area = outline.getBounds();
      const home = () => map.flyToBounds(area, { padding: [20, 20], duration: 0.8 });
      map.setMinZoom(Math.max(map.getBoundsZoom(area) - 1, 12));
      map.setMaxBounds(area.pad(0.35));
      map.options.maxBoundsViscosity = 0.9;
      if (!new URLSearchParams(location.hash.slice(1)).get("pin")) map.fitBounds(area, { padding: [20, 20] });

      const HomeControl = L.Control.extend({
        options: { position: "topright" },
        onAdd() {
          const btn = L.DomUtil.create("button", "home-button leaflet-bar");
          btn.type = "button";
          btn.title = "Back to the study area";
          btn.setAttribute("aria-label", "Back to the study area");
          btn.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 9.5L10 3.5l7 6M5 8v8.5h3.5v-5h3v5H15V8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>';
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
          `<br><a class="street-view" href="${streetViewUrl(lat, lon)}" target="_blank" rel="noopener">${SV_ICON} Street View here</a>` +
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
  // Shown on a first visit only; the "?" button in the top bar brings it back.
  const seen = (() => { try { return localStorage.getItem("welcome-seen"); } catch { return null; } })();
  if (!seen && !new URLSearchParams(location.hash.slice(1)).get("pin")) dlg.showModal();
  dlg.addEventListener("close", () => { try { localStorage.setItem("welcome-seen", "1"); } catch {} });
  dlg.addEventListener("click", (ev) => {
    // Click on the dimmed backdrop (outside the dialog's box) to close.
    const r = dlg.getBoundingClientRect();
    if (ev.target === dlg && (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom)) dlg.close();
  });

  // ---- helpers --------------------------------------------------------------
  // Opens Google Street View at the nearest panorama, in a new tab (no API key needed).
  function streetViewUrl(lat, lon) {
    return `https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=${Number(lat).toFixed(6)},${Number(lon).toFixed(6)}`;
  }
  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function escapeAttr(s) {
    return escapeHtml(s);
  }
})();
