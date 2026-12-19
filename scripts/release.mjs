import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const bump = process.argv[2] || 'patch'; // patch | minor | major | x.y.z
execSync(`npm version ${bump} --no-git-tag-version`, { stdio: 'inherit' });

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const version = pkg.version;

const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
manifest.version = version;
writeFileSync('manifest.json', `${JSON.stringify(manifest, null, 2)}\n`);

try {
  for (const file of readdirSync('release')) {
    if (file.endsWith('.zip')) unlinkSync(join('release', file));
  }
} catch {
  // release/ may not exist yet
}

execSync('npm run typecheck && npm run package', { stdio: 'inherit' });
console.log(`\nPrepared v${version}. Review CHANGELOG.md, then run:`);
console.log(`git add -A && git commit -m "chore(release): v${version}" && git tag -a v${version} -m "Release v${version}" && git push origin main --follow-tags`);
