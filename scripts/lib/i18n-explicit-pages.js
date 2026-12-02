"use strict";

// Repeated explicit pages share initialization, never the site-wide build mode.
function parseExplicitPages(args, flags) {
  const pages = [];
  for (let index = 0; index < args.length; index++) {
    if (args[index] !== "--page") continue;
    const value = args[index + 1];
    if (typeof value !== "string" || value.startsWith("--")) throw new Error("--page requires a page path.");
    pages.push(value.replace(/^\//, "").replace(/\/$/, ""));
    index++;
  }
  if (pages.length > 1) {
    if (flags.lang !== "fr" || !flags.overwriteExisting || flags.all || flags.validate || args.some(arg => arg.startsWith("--refresh-"))) {
      throw new Error("Multiple explicit pages require --lang fr --overwrite-existing without all, validate, or refresh modes.");
    }
    if (pages.some(page => !/^[a-z0-9]+(?:[/-][a-z0-9]+)*$/.test(page)) || new Set(pages).size !== pages.length) {
      throw new Error("Multiple explicit pages must be unique safe relative page paths.");
    }
  }
  return pages;
}
module.exports = { parseExplicitPages };
