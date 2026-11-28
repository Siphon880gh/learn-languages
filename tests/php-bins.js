'use strict';
// PHP binaries to test against: $PHP_BINS (colon-separated) or the MAMP 7.4 / 8.x builds plus `php` on PATH.
const fs = require('fs');
const { execFileSync } = require('child_process');
function phpBins() {
  const list = process.env.PHP_BINS ? process.env.PHP_BINS.split(':') : [
    '/Applications/MAMP/bin/php/php7.4.33/bin/php',
    '/Applications/MAMP/bin/php/php8.2.0/bin/php',
    'php'
  ];
  const seen = new Set();
  const out = [];
  for (const bin of list) {
    if (bin.includes('/') && !fs.existsSync(bin)) continue;
    try {
      const v = execFileSync(bin, ['-r', 'echo PHP_VERSION;'], { encoding: 'utf8' }).trim();
      if (!seen.has(v)) { seen.add(v); out.push({ bin, version: v }); }
    } catch (e) { /* not installed */ }
  }
  return out;
}
module.exports = { phpBins };
