import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../rival-nav.css',import.meta.url),'utf8');
test('no nav15 floating layer',()=>{assert.ok(!html.includes('nav15'));assert.ok(!fs.existsSync(new URL('../nav15.css',import.meta.url)));});
test('single fixed following bar',()=>{assert.match(css,/header\.top\{position:fixed/);assert.match(css,/\.burger\[aria-expanded="true"\] \.icoClose/);});
test('six icon links with targets',()=>{
  const items=[...html.matchAll(/class="menuItem" href="#([a-z]+)"/g)].map(m=>m[1]);
  assert.deepEqual(items,['receipt','tape','pricing','notify','proof','top']);
  assert.equal((html.match(/class="menuIcon"/g)||[]).length,6);
  for(const id of items)assert.ok(html.includes('id="'+id+'"'),id);
});
test('no admission copy in footer',()=>{assert.ok(!/product concept|honest limits/i.test(html));});
