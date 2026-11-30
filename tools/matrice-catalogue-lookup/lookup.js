"use strict";

const search = document.querySelector("#search");
const model = document.querySelector("#model");
const includeSharedModels = document.querySelector("#include-shared-models");
const filters = document.querySelector("#filters");
const results = document.querySelector("#results");
const count = document.querySelector("#result-count");
const download = document.querySelector("#download");
const shareFilters = document.querySelector("#share-filters");

const collator = new Intl.Collator("en", { numeric: true });
const listings = MATRICE_CATALOGUE.map(([title, label, url]) => ({
  title, label, url, searchable: title.toLowerCase()
}));
const labels = [...new Set(listings.map(row => row.label).filter(Boolean))].sort(collator.compare);
for (const label of labels) {
  model.add(new Option(label, label));
}

const preset = new URLSearchParams(window.location.search);
const presetModel = preset.get("model");
if (presetModel === "__unparsed" || labels.includes(presetModel)) {
  model.value = presetModel;
}
search.value = preset.get("q") ?? "";
if (includeSharedModels) {
  includeSharedModels.checked = preset.get("shared") === "1";
}

function matchingListings() {
  const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const label = model.value === "__unparsed" ? "" : model.value;
  const includeOtherLabels = includeSharedModels?.checked && !includeSharedModels.disabled;
  return listings.filter(row =>
    (!model.value || row.label === label ||
      (includeOtherLabels && row.label.replace(/ Series$/, "").split(/\s*\/\s*/).includes(label))) &&
    terms.every(term => row.searchable.includes(term))
  );
}

function render() {
  if (includeSharedModels) {
    includeSharedModels.disabled = !/^\d+[A-Z]*$/.test(model.value);
    if (includeSharedModels.disabled) includeSharedModels.checked = false;
  }
  const matches = matchingListings();
  const rows = document.createDocumentFragment();
  for (const row of matches) {
    const tr = document.createElement("tr");
    const titleCell = tr.insertCell();
    const titleLink = document.createElement("a");
    titleLink.href = row.url;
    titleLink.textContent = row.title;
    titleCell.append(titleLink);
    tr.insertCell().textContent = row.label || "Needs manual interpretation";
    rows.append(tr);
  }

  if (!matches.length) {
    const tr = document.createElement("tr");
    const cell = tr.insertCell();
    cell.colSpan = 2;
    cell.textContent = "No matching listings. Try fewer words or a different model label.";
    rows.append(tr);
  }

  results.replaceChildren(rows);
  count.textContent = matches.length + " of " + listings.length + " listings";
  download.disabled = !matches.length;

  if (shareFilters) {
    const shareUrl = new URL(window.location.pathname, window.location.origin);
    if (model.value) shareUrl.searchParams.set("model", model.value);
    if (includeSharedModels?.checked) shareUrl.searchParams.set("shared", "1");
    if (search.value.trim()) shareUrl.searchParams.set("q", search.value.trim());
    shareFilters.href = shareUrl;
    shareFilters.hidden = false;
  }
}

function csvCell(value) {
  return '"' + value.replaceAll('"', '""') + '"';
}

download.addEventListener("click", () => {
  const rows = matchingListings().map(row => [row.title, row.label, row.url]);
  rows.unshift(["exact_title", "title_model_label", "product_url"]);
  const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "matrice-parts-matches-2026-11-30.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
filters.addEventListener("submit", event => event.preventDefault());
filters.addEventListener("reset", () => requestAnimationFrame(render));
search.addEventListener("input", render);
model.addEventListener("change", render);
includeSharedModels?.addEventListener("change", render);
render();
