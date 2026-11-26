// 정밀 분석기(Kiwi) 작업자: 페이지와 따로 돌아가 화면이 멈추지 않게 함
import { KiwiBuilder } from './kiwi/index.js';

const BASE = new URL('./kiwi/', import.meta.url);
// 모델 파일: 압축(zip) 파일. 같은 폴더의 kiwi/model/ 에서 먼저 찾고(GitHub 등), 없으면 claude.ai 자산 주소에서 받음
const B = (id) => new URL('/_blob/' + id, self.location.origin).href;
const L = (name) => 'model/' + name;
const FILES = [
  ['default.dict', [[L('default.dict.zip'), B('abe1207f3d771210a40246b80c76e775')]], 1008388],
  ['sj.morph', [[L('sj.morph.zip'), B('58dd8bd00aa7a0297ff0ddc7db93d9e5')]], 882509],
  ['extract.mdl', [[L('extract.mdl.zip'), B('684ba408c25c6b9e1944fafa44c0cc1b')]], 14356],
  ['combiningRule.txt', [[L('combiningRule.txt.zip'), B('62e95163089c1b1c890dbb8ac3fcf731')]], 1389],
  ['multi.dict', [[L('multi.dict.zip'), B('9ca044e102d8cfdbf25605c5fc155a89')]], 3979655],
  ['typo.dict', [[L('typo.dict.zip'), B('f28e09004fbd1fe2fc2ad73ac2119f91')]], 360],
  ['sj.knlm', [[L('sj.knlm.part0.zip'), B('9da3f57ec8371c7f0eeb596618d60c57')], [L('sj.knlm.part1.zip'), B('523ca7bb5cee35a4e62bdedd6fa68079')]], 12513447 + 13884512],
];
const WASM = 1643990;
const TOTAL = FILES.reduce((s, f) => s + f[2], 0) + WASM;
let kiwi = null, loaded = 0;

async function unzip(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.length < 30 || v.getUint32(0, true) !== 0x04034b50) return buf;
  const method = v.getUint16(8, true), csize = v.getUint32(18, true), n = v.getUint16(26, true), x = v.getUint16(28, true);
  const data = buf.subarray(30 + n + x, 30 + n + x + csize);
  if (method === 0) return data;
  const out = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  return new Uint8Array(out);
}
async function get(cands) {
  let r = null;
  for (const c of cands) { try { const x = await fetch(new URL(c, BASE)); if (x.ok) { r = x; break; } } catch (e) {} }
  if (!r) throw new Error('파일을 받지 못함: ' + cands[0]);
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); loaded += b.length; tick(); return b; }
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; loaded += value.length; tick(); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
let last = 0;
function tick() { const now = Date.now(); if (now - last > 150) { last = now; postMessage({ type: 'progress', loaded, total: TOTAL }); } }

async function init() {
  const modelFiles = {};
  for (const [name, parts] of FILES) {
    const bufs = [];
    for (const p of parts) bufs.push(await unzip(await get(p)));
    if (bufs.length === 1) modelFiles[name] = bufs[0];
    else { const n = bufs.reduce((s, b) => s + b.length, 0), m = new Uint8Array(n); let o = 0; for (const b of bufs) { m.set(b, o); o += b.length; } modelFiles[name] = m; }
  }
  postMessage({ type: 'progress', loaded: TOTAL - WASM, total: TOTAL, phase: 'build' });
  const builder = await KiwiBuilder.create(new URL('kiwi-wasm.wasm', BASE).href);
  kiwi = await builder.build({ modelFiles, modelType: 'knlm' });
  postMessage({ type: 'ready' });
}

onmessage = async (e) => {
  const m = e.data;
  if (m.type === 'init') {
    try { await init(); } catch (err) { postMessage({ type: 'error', message: String(err && err.message || err) }); }
  } else if (m.type === 'analyze') {
    if (!kiwi) { postMessage({ type: 'result', id: m.id, error: 'not ready' }); return; }
    try {
      const out = m.texts.map(t => { const r = kiwi.analyze(t); const toks = (r.tokens || (r[0] && r[0].tokens) || []); return toks.map(k => [k.str, k.tag, k.position, k.length]); });
      postMessage({ type: 'result', id: m.id, out });
    } catch (err) { postMessage({ type: 'result', id: m.id, error: String(err) }); }
  }
};
