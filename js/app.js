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

  const panel = document.getElementById("era-panel");
  L.DomEvent.disableClickPropagation(panel);
  L.DomEvent.disableScrollPropagation(panel);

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
    const sources = Object.fromEntries((e.sources || []).map((s, i) => [s.id, { ...s, n: i + 1 }]));
    const ref = (id) => (sources[id] ? `<sup><a href="#src-${e.id}-${sources[id].n}">[${sources[id].n}]</a></sup>` : "");

    const images = (e.images || [])
      .filter((im) => im.publish !== false)
      .map((im) => `<figure><img src="${escapeAttr(im.file)}" alt="${escapeAttr(im.caption || e.title)}" loading="lazy">
        <figcaption>${escapeHtml(im.caption || "")}${im.date ? " (" + escapeHtml(im.date) + ")" : ""}
        <span class="rights">${escapeHtml(im.rights || "")}</span></figcaption></figure>`)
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
      <p>${escapeHtml(e.summary || "")}</p>
      ${timeline ? `<h3>Timeline</h3><ol class="timeline">${timeline}</ol>` : ""}
      ${questions ? `<h3>Open questions</h3><ul>${questions}</ul>` : ""}
      ${srcList ? `<h3>Sources</h3><ol class="sources">${srcList}</ol>` : ""}
    </article>`;
  }

  fetch("data/entries.json")
    .then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then((entries) => {
      const markers = {};
      entries.forEach((e) => {
        markers[e.id] = L.marker([e.lat, e.lon], { title: e.title, alt: e.title })
          .bindPopup(popupHtml(e), { maxWidth: 360, minWidth: 260, maxHeight: 420, autoPanPadding: [20, 60] })
          .on("popupopen", () => {
            const p = new URLSearchParams(location.hash.slice(1));
            p.set("pin", e.id);
            history.replaceState(null, "", "#" + p.toString());
          })
          .addTo(map);
      });
      const pin = new URLSearchParams(location.hash.slice(1)).get("pin");
      if (pin && markers[pin]) {
        map.setView(markers[pin].getLatLng(), 16);
        markers[pin].openPopup();
      }
    })
    .catch((err) => console.error("Could not load entries:", err));

  // ---- Coordinates helper (for adding pins) --------------------------------
  // Right-click (or long-press on a phone) shows the latitude and longitude
  // to paste into the editor.
  map.on("contextmenu", (ev) => {
    const lat = ev.latlng.lat.toFixed(5);
    const lon = ev.latlng.lng.toFixed(5);
    L.popup()
      .setLatLng(ev.latlng)
      .setContent(`<div class="coords">Latitude <code>${lat}</code><br>Longitude <code>${lon}</code></div>`)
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
