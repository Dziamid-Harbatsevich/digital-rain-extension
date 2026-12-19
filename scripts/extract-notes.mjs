import { readFileSync, writeFileSync } from 'node:fs';

const version = (process.argv[2] || '').replace(/^v/, '');
const lines = readFileSync('CHANGELOG.md', 'utf8').split(/\r?\n/);
const headerPrefix = `## [${version}]`;

let capturing = false;
const captured = [];

for (const line of lines) {
  if (line.startsWith('## [')) {
    if (capturing) break;
    if (line.startsWith(headerPrefix)) {
      capturing = true;
      continue;
    }
  } else if (capturing) {
    captured.push(line);
  }
}

const body = captured.join('\n').trim();
if (!body) {
  console.error(`Missing or empty CHANGELOG.md section for [${version}]`);
  process.exit(1);
}

writeFileSync('RELEASE_NOTES.md', `${body}\n`);
console.log(`Extracted ${body.length} chars of release notes for v${version}`);
