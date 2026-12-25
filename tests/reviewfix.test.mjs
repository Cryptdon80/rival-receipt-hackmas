import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const api=fs.readFileSync(new URL('../api/context-receipt.js',import.meta.url),'utf8');
test('mean matches rows no zero headline',()=>{assert.match(html,/id="rTotal">77</);assert.match(html,/\(57 \+ 90 \+ 85 \+ 68 \+ 86\) \/ 5 = 77/);assert.doesNotMatch(app,/countTo\(\$\("#rTotal"\)/);});
test('context route server key only',()=>{assert.match(api,/CONTEXT_DEV_API_KEY/);assert.match(api,/api\.context\.dev\/v1\/web\/scrape/);assert.doesNotMatch(html,/Context\.dev connection on the roadmap/);});
