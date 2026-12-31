import { copyFile, cp, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const source = resolve(scriptDirectory, '../src/core/node-project-store.mjs');
const destination = resolve(scriptDirectory, '../.build/core/node-project-store.mjs');
await mkdir(dirname(destination), { recursive: true });
await copyFile(source, destination);
await cp(resolve(scriptDirectory, '../src/assets'), resolve(scriptDirectory, '../.build/assets'), { recursive: true });
