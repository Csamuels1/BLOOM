#!/usr/bin/env node
// Dependency-audit gate for BLOOM.
//
// Plain `npm audit` cannot pass while Expo's CLI build toolchain carries known
// transitive advisories that only upstream can fix. This gate keeps the audit
// meaningful: it FAILS on any advisory that is not on the explicit, justified
// allowlist below. That means a newly introduced advisory, or any advisory on a
// package that actually ships to users, still breaks CI. The allowlisted entries
// are limited to Expo CLI / build-time tooling that never reaches the app bundle
// and, where applicable, are additionally mitigated by patch-package or
// package.json `overrides`.
//
// See docs/SECURITY_PATCHES.md for the full justification of each entry and the
// review record. Update both this file and that document together.
//
// Usage: node scripts/security-audit.cjs

'use strict';

const { spawnSync } = require('node:child_process');

/**
 * Accepted advisories (by GHSA id). Every entry is a build-time-only Expo CLI
 * dependency that is not part of the shipped application bundle. Prune an entry
 * once upstream removes the advisory; the gate reports stale entries so the list
 * cannot silently rot.
 */
const ALLOWLIST = new Map([
  [
    'GHSA-qr28-fpjm-wq7f',
    'decode-uri-component (expo-router url parsing, build tooling); patched via overrides + patches/query-string.',
  ],
  [
    'GHSA-g3hv-75wg-m249',
    'minimatch (Expo CLI / build tooling); not in app bundle.',
  ],
  [
    'GHSA-c859-jr93-m5j4',
    'minimatch (Expo CLI / build tooling); not in app bundle.',
  ],
  [
    'GHSA-4x64-245j-54h4',
    'css-what (react-native-svg CSS selector helper); absent from the Android, iOS and web bundles.',
  ],
  [
    'GHSA-2xp8-p559-r942',
    'css-what (react-native-svg CSS selector helper); absent from the Android, iOS and web bundles.',
  ],
  [
    'GHSA-9j36-46c5-8qff',
    'css-what (react-native-svg CSS selector helper); absent from the Android, iOS and web bundles.',
  ],
  [
    'GHSA-rwwr-mcmf-whxp',
    'plist 3 (simple-plist via xcode: iOS project tooling at build time); not in app bundle.',
  ],
  [
    'GHSA-wp8c-jm64-5g84',
    'parse5 7 (jsdom via jest-environment-jsdom: test runner only); not in app bundle.',
  ],
  [
    'GHSA-42h4-gpjh-8xhf',
    'domutils 3 (css-select via react-native-svg CSS helper); absent from the Android, iOS and web bundles.',
  ],
  [
    'GHSA-qx47-vpjg-465w',
    'domutils 3 (css-select via react-native-svg CSS helper); absent from the Android, iOS and web bundles.',
  ],
  [
    'GHSA-f3vc-4w2g-4762',
    'domutils 3 (css-select via react-native-svg CSS helper); absent from the Android, iOS and web bundles.',
  ],
  [
    'GHSA-5pwf-qwq7-cwxj',
    'domutils 3 (css-select via react-native-svg CSS helper); absent from the Android, iOS and web bundles.',
  ],
  [
    'GHSA-pvqx-4ghw-x6gp',
    'domutils 3 (css-select via react-native-svg CSS helper); absent from the Android, iOS and web bundles.',
  ],
  [
    'GHSA-67qx-9g9r-35qr',
    'domutils 3 (css-select via react-native-svg CSS helper); absent from the Android, iOS and web bundles.',
  ],
]);

function runAudit() {
  // Static command string with shell:true: works for npm's .cmd shim on
  // Windows and avoids DEP0190 (which only warns on an args array + shell).
  const result = spawnSync('npm audit --json', {
    encoding: 'utf8',
    shell: true,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) {
    throw new Error(`Failed to run npm audit: ${result.error.message}`);
  }
  if (!result.stdout) {
    throw new Error('npm audit produced no output.');
  }
  return JSON.parse(result.stdout);
}

function collectAdvisories(report) {
  const advisories = new Map();
  const vulns = report.vulnerabilities || {};
  for (const node of Object.values(vulns)) {
    for (const via of node.via || []) {
      if (typeof via !== 'object' || !via.url) continue;
      const ghsa = String(via.url).split('/').pop();
      advisories.set(ghsa, {
        ghsa,
        module: via.name,
        severity: via.severity,
        title: via.title,
        url: via.url,
      });
    }
  }
  return advisories;
}

/**
 * Partition advisories against the allowlist. Pure function for testing.
 * @param {Map<string, object>} advisories
 * @param {Map<string, string>} allowlist
 */
function evaluate(advisories, allowlist) {
  const unexpected = [];
  const seen = new Set();
  for (const advisory of advisories.values()) {
    seen.add(advisory.ghsa);
    if (!allowlist.has(advisory.ghsa)) {
      unexpected.push(advisory);
    }
  }
  const stale = [...allowlist.keys()].filter((ghsa) => !seen.has(ghsa));
  return { unexpected, stale, seenCount: seen.size };
}

function main() {
  const report = runAudit();
  const advisories = collectAdvisories(report);

  const { unexpected, stale, seenCount } = evaluate(advisories, ALLOWLIST);
  if (stale.length > 0) {
    console.warn('Allowlisted advisories no longer present (prune them):');
    for (const ghsa of stale) console.warn(`  - ${ghsa}`);
    console.warn('');
  }

  if (unexpected.length > 0) {
    console.error('Dependency audit failed: advisories not on the allowlist.');
    for (const a of unexpected) {
      console.error(`  - [${a.severity}] ${a.module} ${a.ghsa} ${a.title}`);
    }
    console.error('');
    console.error('Fix the dependency, or (only for an accepted build-time');
    console.error(
      'advisory) add it to ALLOWLIST with justification and update',
    );
    console.error('docs/SECURITY_PATCHES.md.');
    process.exit(1);
  }

  console.log(
    `Dependency audit passed: ${seenCount} known advisory(ies), all allowlisted (build-time Expo tooling).`,
  );
}

module.exports = { ALLOWLIST, collectAdvisories, evaluate };

if (require.main === module) {
  main();
}
