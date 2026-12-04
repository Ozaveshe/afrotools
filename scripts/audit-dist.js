#!/usr/bin/env node
/**
 * Verifies that the Netlify publish artifact contains only public site output.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const REQUIRED_PATHS = [
  // Canonical French calculators must win over the retained source-only wrappers.
  'fr/cape-verde/cv-paye/index.html',
  'fr/cape-verde/cv-vat/index.html',
  'fr/eq-guinea/gq-paye/index.html',
  'fr/eq-guinea/gq-vat/index.html',
  'index.html',
  '404.html',
  '_headers',
  '_redirects',
  'robots.txt',
  'sitemap.xml',
  'jamb/original-practice/index.html',
  'data/jamb/pools/original-practice.json',
  'data/jamb/pools/original-practice-index.json',
  'assets/js/data/swahili-legal-property-routes.json',
  'assets/js/data/swahili-legal-remaining-routes.json',
  'assets',
  'tools'
];

const FORBIDDEN_PATHS = [
  // Flat wrappers would shadow the canonical directories and create refresh loops.
  'fr/cape-verde/cv-paye.html',
  'fr/cape-verde/cv-vat.html',
  'fr/eq-guinea/gq-paye.html',
  'fr/eq-guinea/gq-vat.html',
  'data/automation',
  'data/jamb/review-ledger.json',
  'data/image-generation',
  'assets/img/new',
  'package.json',
  'package-lock.json',
  'AGENTS.md',
  'deno.lock',
  '.env',
  '.env.example',
  '.mcp.json',
  '.codex',
  '.codex-worktrees',
  '.worktrees',
  '.agents',
  '.github',
  '.claude',
  'admin',
  'afrotools-mission-control.html',
  'afrotools-sentinel',
  'artifacts',
  'docs',
  'data/registry',
  'fr/docs',
  'fr/widgets/iframe/template.html',
  'lang',
  'mc-7a2f9x.html',
  'missing-entries-formatted.txt',
  'missing-entries.json',
  'netlify',
  'node_modules',
  'ops',
  'prompts',
  'reports',
  'scripts',
  'supabase',
  'test-results',
  'tests',
  'assets/js/ai/prompt-registry.js',
  'tools/afrostream/admin.html',
  'tools/afroatlas/_country-template.html',
  'widgets/iframe/template.html'
];

const FORBIDDEN_FILE_PATTERNS = [
  /^[^/]+\.(?:[cm]?[jt]s|[jt]sx)$/i,
  /^data\/jamb\/(?!pools$|universities\.json$|flashcard-decks\.json$|pools\/(?:index|practice-pool|original-practice|original-practice-index|patterns|english|mathematics|physics|chemistry|biology|government|economics|literature|crk|commerce|accounts)\.json$).+$/i,
  /(^|\/)package(?:-lock)?\.json$/i,
  /^.*\.(?:pid|exit)$/i,
  /^.*\.md$/i,
  /^.*\.ps1$/i,
  /^.*\.py$/i,
  /^.*\.sql$/i,
  /^.*\.toml$/i,
  /^.*\.ya?ml$/i,
  /^.*PROMPT.*$/i,
  /^.*SECRET.*$/i
];

// Public protocol endpoints are the only dot-prefixed deploy paths allowed.
// Keep this file-level allowlist aligned with scripts/build-dist.js so adding
// another hidden file cannot silently broaden the publish surface.
const ALLOWED_HIDDEN_PATHS = new Set([
  '.well-known',
  '.well-known/security.txt'
]);

function isForbiddenFile(relativePath) {
  // The explicitly allowed public root worker is the only root JS exception.
  return relativePath !== 'service-worker.js' &&
    FORBIDDEN_FILE_PATTERNS.some((pattern) => pattern.test(relativePath));
}

function exists(relativePath) {
  return fs.existsSync(path.join(DIST, relativePath));
}

function walk(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(DIST, full).replace(/\\/g, '/');
    results.push(rel);
    if (entry.isDirectory()) walk(full, results);
  }
  return results;
}

function isExternalAsset(src) {
  return /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(src) ||
    /^(?:data:|mailto:|tel:|#)/i.test(src);
}

function resolveAssetPath(htmlRel, src) {
  const cleanSrc = src.split('#')[0].split('?')[0];
  if (!cleanSrc || isExternalAsset(cleanSrc)) return null;
  if (cleanSrc.startsWith('/')) return cleanSrc.slice(1);
  return path.posix.normalize(path.posix.join(path.posix.dirname(htmlRel), cleanSrc));
}

function runtimeJsonReferences(source) {
  const matches = source.matchAll(/\bfetch\s*\(\s*(["'`])(\/(?:data\/registry|assets\/js\/data)\/[^"'`?&$\s#]+\.json)(?:[?#][^"'`$\s]*)?\1/g);
  return [...new Set(Array.from(matches, (match) => match[2].slice(1)))];
}

function auditLocalScriptRefs(failures, files, distRoot = DIST) {
  const checkedScripts = new Set();
  const reported = new Set();
  function auditRuntimeJson(source, owner) {
    for (const asset of runtimeJsonReferences(source)) {
      const key = `${owner}:${asset}`;
      if (!fs.existsSync(path.join(distRoot, asset)) && !reported.has(key)) {
        reported.add(key);
        failures.push(`Missing runtime JSON referenced by ${owner}: ${asset}`);
      }
    }
  }

  for (const rel of files) {
    if (!rel.endsWith('.html')) continue;
    const html = fs.readFileSync(path.join(distRoot, rel), 'utf8');
    const scripts = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi);
    for (const [, attributes, inline] of scripts) {
      const src = attributes.match(/(?:^|\s)src\s*=\s*(["'])(.*?)\1/i);
      if (!src) {
        auditRuntimeJson(inline, rel);
        continue;
      }
      const asset = resolveAssetPath(rel, src[2]);
      if (!asset) continue;
      const file = path.join(distRoot, asset);
      if (!fs.existsSync(file)) {
        failures.push(`Missing local script referenced by ${rel}: ${src[2]} -> ${asset}`);
      } else if (!checkedScripts.has(asset)) {
        checkedScripts.add(asset);
        auditRuntimeJson(fs.readFileSync(file, 'utf8'), asset);
      }
    }
  }
}

function main() {
  const failures = [];

  if (!fs.existsSync(DIST)) {
    failures.push('dist/ does not exist. Run npm run build:deploy first.');
  } else {
    for (const required of REQUIRED_PATHS) {
      if (!exists(required)) failures.push(`Missing required deploy path: ${required}`);
    }

    for (const forbidden of FORBIDDEN_PATHS) {
      if (exists(forbidden)) failures.push(`Forbidden deploy path present: ${forbidden}`);
    }

    const files = walk(DIST);
    for (const rel of files) {
      const hasHiddenSegment = rel.split('/').some((segment) => segment.startsWith('.'));
      if (hasHiddenSegment && !ALLOWED_HIDDEN_PATHS.has(rel)) {
        failures.push(`Hidden path present in dist: ${rel}`);
      }
      if (isForbiddenFile(rel)) {
        failures.push(`Forbidden file type/name present in dist: ${rel}`);
      }
    }

    auditLocalScriptRefs(failures, files);
    try { require('./audit-jamb-publication').audit(DIST); }
    catch (error) { failures.push('JAMB review publication: ' + error.message); }
  }

  if (failures.length) {
    console.error('Deploy artifact audit failed:');
    failures.slice(0, 80).forEach((failure) => console.error(`  - ${failure}`));
    if (failures.length > 80) console.error(`  ...and ${failures.length - 80} more`);
    process.exit(1);
  }

  console.log('Deploy artifact audit passed.');
}

if (require.main === module) main();
module.exports = { isForbiddenFile, auditLocalScriptRefs };
