#!/usr/bin/env node
// Build-less syntax check: runs `node --check` on every JS file in js/.
// Requires only Node.js; no package.json or npm dependencies.
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const jsDir = join(process.cwd(), 'js');
const failed = [];

for (const file of readdirSync(jsDir).filter(f => f.endsWith('.js'))) {
    const full = join(jsDir, file);
    try {
        execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
        console.log('OK   ' + file);
    } catch (err) {
        failed.push(file);
        console.error('FAIL ' + file);
        if (err.stderr) process.stderr.write(String(err.stderr));
    }
}

if (failed.length > 0) {
    console.error(`\n${failed.length} file(s) failed syntax check: ${failed.join(', ')}`);
    process.exit(1);
}
console.log('\nAll JS files pass syntax check.');