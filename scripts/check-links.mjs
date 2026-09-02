#!/usr/bin/env node
// Build-less site check: flags dead relative links and placeholder hrefs
// in the HTML files at the repo root.
// Requires only Node.js; no package.json or npm dependencies.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const htmlFiles = readdirSync(root).filter(f => f.endsWith('.html'));
let issues = 0;

for (const html of htmlFiles) {
    const raw = readFileSync(join(root, html), 'utf8');
    // Ignore HTML comments so commented-out (disabled) blocks are not flagged
    const content = raw.replace(/<!--[\s\S]*?-->/g, '');

    // Relative hrefs (skip external, anchors, mailto/tel, protocol-relative)
    const linkRe = /href="([^"]*)"/g;
    let m;
    while ((m = linkRe.exec(content)) !== null) {
        const href = m[1];
        if (!href) continue;
        if (href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto') || href.startsWith('tel')) continue;

        const target = href.split('#')[0].split('?')[0];
        if (target && !existsSync(join(root, target))) {
            issues++;
            console.error(`DEAD  ${html}: href="${href}" -> ${target} not found`);
        }
    }

    // Local image references
    const imgRe = /src="([^"]*)"/g;
    while ((m = imgRe.exec(content)) !== null) {
        const src = m[1];
        if (!src || src.startsWith('http') || src.startsWith('data:')) continue;
        const target = src.split('?')[0];
        if (!existsSync(join(root, target))) {
            issues++;
            console.error(`MISS  ${html}: src="${src}" -> ${target} not found`);
        }
    }

    // Placeholder links (informational; several are handled by JS handlers)
    const placeholderRe = /href="#"/g;
    const placeholders = content.match(placeholderRe);
    if (placeholders) {
        console.warn(`TODO  ${html}: ${placeholders.length} placeholder href="#" (verify JS handles them)`);
    }
}

if (issues > 0) {
    console.error(`\n${issues} dead link(s)/missing asset(s) found.`);
    process.exit(1);
}
console.log('No dead links or missing local assets found.');