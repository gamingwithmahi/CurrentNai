"use strict";

function normalizeVariantSelection(selection, variants) {
  const configured = Array.isArray(variants) ? variants : [];
  const chosen = Array.isArray(selection) ? selection : [];
  if (chosen.length !== configured.length) {
    return { error: configured.length ? "Choose an option for every product variant." : "This product does not have selectable variants." };
  }
  const normalized = [];
  for (const group of configured) {
    const name = typeof group?.name === "string" ? group.name.trim() : "";
    const options = Array.isArray(group?.options) ? group.options : [];
    if (!name || !options.length) return { error: "This product has an invalid variant configuration." };
    const matches = chosen.filter(item => item && typeof item.name === "string" && item.name.trim().toLowerCase() === name.toLowerCase());
    if (matches.length !== 1) return { error: "Choose one valid option for each product variant." };
    const selected = typeof matches[0].option === "string" ? matches[0].option.trim() : "";
    const option = options.find(value => typeof value === "string" && value.trim().toLowerCase() === selected.toLowerCase());
    if (!option) return { error: "A selected product option is unavailable. Refresh your cart." };
    normalized.push({ name, option: option.trim() });
  }
  if (chosen.some(item => !normalized.some(value => value.name.toLowerCase() === String(item?.name || "").trim().toLowerCase()))) {
    return { error: "A selected product option is invalid." };
  }
  return { selections: normalized, label: normalized.map(item => item.name + ": " + item.option).join(" / ") };
}

module.exports = { normalizeVariantSelection };
