import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const pack = path.resolve(root, "..", "khojsewa-hosting");
const standalone = path.join(root, ".next", "standalone");
if (!existsSync(path.join(standalone, "server.js"))) {
  throw new Error("Run npm run build before packing the hosting zip.");
}

rmSync(pack, { recursive: true, force: true });
cpSync(standalone, pack, { recursive: true });
cpSync(path.join(root, "public"), path.join(pack, "public"), { recursive: true });
mkdirSync(path.join(pack, ".next"), { recursive: true });
cpSync(path.join(root, ".next", "static"), path.join(pack, ".next", "static"), { recursive: true });

const engineName = "libquery_engine-debian-openssl-1.0.x.so.node";
const engineSource = path.join(root, "node_modules", ".prisma", "client", engineName);
if (!existsSync(engineSource)) throw new Error("The Debian OpenSSL 1.0 Prisma engine is missing. Run npx prisma generate.");
const engineDest = path.join(pack, "node_modules", ".prisma", "client");
mkdirSync(engineDest, { recursive: true });
cpSync(engineSource, path.join(engineDest, engineName));

function removeSecrets(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const info = statSync(full);
    if (info.isDirectory()) {
      removeSecrets(full);
      continue;
    }
    if (entry === ".env" || entry === ".env.local" || entry === ".env.production" || entry.endsWith(".dll.node")) rmSync(full);
  }
}
removeSecrets(pack);

const serverPath = path.join(pack, "server.js");
let server = readFileSync(serverPath, "utf8");
if (!server.includes("const hostname = process.env.HOSTNAME || '0.0.0.0'")) {
  throw new Error("Could not find the hostname line in server.js");
}
server = server.replace("const hostname = process.env.HOSTNAME || '0.0.0.0'", "const hostname = '0.0.0.0'");
server = server.replace(
  "const path = require('path')\n\nconst dir = path.join(__dirname)\n\nprocess.env.NODE_ENV = 'production'\nprocess.chdir(__dirname)",
  `const fs = require('fs')
const path = require('path')

const dir = path.join(__dirname)

function loadEnv(file) {
  if (!fs.existsSync(file)) return
  for (const line of fs.readFileSync(file, 'utf8').split(/\\r?\\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1)
    if (!process.env[key]) process.env[key] = value
  }
}

loadEnv(path.join(dir, '.env'))
process.env.NODE_ENV = 'production'
process.chdir(dir)

const queryEngine = path.join(dir, 'node_modules', '.prisma', 'client', 'libquery_engine-debian-openssl-1.0.x.so.node')
if (fs.existsSync(queryEngine)) process.env.PRISMA_QUERY_ENGINE_LIBRARY = queryEngine`,
);
if (!server.includes("PRISMA_QUERY_ENGINE_LIBRARY")) throw new Error("Could not add the Prisma engine path.");
server = server.replace(
  "process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify(nextConfig)",
  `nextConfig.outputFileTracingRoot = dir
if (nextConfig.turbopack) nextConfig.turbopack.root = dir
process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify(nextConfig)`,
);
server = server.replace(
  `}).catch((err) => {
  console.error(err);
  process.exit(1);
});`,
  `}).catch((err) => {
  const message = err && err.stack ? err.stack : String(err)
  try { fs.appendFileSync(path.join(dir, 'startup-error.log'), message + '\\n') } catch {}
  console.error(err);
  process.exit(1);
});`,
);
writeFileSync(serverPath, server);
console.log(`Hosting pack ready: ${pack}`);
