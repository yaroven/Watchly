const fs = require("node:fs");
const path = require("node:path");

const args = process.argv.slice(2);
const without = new Set();
const positional = [];
for (let index = 0; index < args.length; index++) {
  if (args[index] === "--without") without.add(args[++index]);
  else positional.push(args[index]);
}
const [from, to, ...roots] = positional;

if (!from || !to || roots.length === 0) {
  console.error(
    "usage: copy-package-closure.cjs <node_modules> <target node_modules> <package...> [--without <package>]...",
  );
  process.exit(1);
}

const sourceRoot = path.resolve(from);
const targetRoot = path.resolve(to);
const store = path.join(sourceRoot, ".pnpm");

function locate(name, fromDir) {
  for (let dir = fromDir; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, "node_modules", name);
    if (fs.existsSync(path.join(candidate, "package.json"))) return fs.realpathSync(candidate);
    if (dir === path.dirname(dir) || dir === path.dirname(sourceRoot)) return null;
  }
}

function storeEntryOf(packageDir) {
  const relative = path.relative(store, packageDir);
  if (relative.startsWith("..")) throw new Error(`${packageDir} is not in ${store}`);
  return relative.split(path.sep)[0];
}

const entries = new Set();
const seen = new Set();
const pending = roots.map((name) => {
  const dir = locate(name, sourceRoot);
  if (!dir) throw new Error(`${name} is not installed in ${sourceRoot}`);
  return dir;
});

while (pending.length > 0) {
  const dir = pending.pop();
  if (seen.has(dir)) continue;
  seen.add(dir);
  entries.add(storeEntryOf(dir));

  const manifest = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  const optional = new Set([
    ...Object.keys(manifest.optionalDependencies ?? {}),
    ...Object.keys(manifest.peerDependencies ?? {}),
  ]);
  const names = [...Object.keys(manifest.dependencies ?? {}), ...optional];

  for (const name of names) {
    if (without.has(name)) continue;
    const found = locate(name, dir);
    if (found) pending.push(found);
    else if (!optional.has(name))
      throw new Error(`${manifest.name} needs ${name}, which is not installed`);
  }
}

for (const entry of entries) {
  fs.cpSync(path.join(store, entry), path.join(targetRoot, ".pnpm", entry), {
    recursive: true,
    verbatimSymlinks: true,
  });
}

for (const name of roots) {
  const link = path.join(targetRoot, name);
  fs.mkdirSync(path.dirname(link), { recursive: true });
  fs.symlinkSync(fs.readlinkSync(path.join(sourceRoot, name)), link);
}

console.log(`${roots.length} packages and ${entries.size} store entries copied to ${targetRoot}`);
