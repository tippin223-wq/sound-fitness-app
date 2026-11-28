const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');

const source = fs.readFileSync('components/dashboard/DashboardExperience.tsx', 'utf8');
const ast = ts.createSourceFile('header.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let flip;
function visit(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'runDashboardHeaderFocusFlip') flip = node.getText(ast);
  ts.forEachChild(node, visit);
}
visit(ast);
assert.ok(flip);

function harness(reducedMotion = false) {
  const values = new Map();
  const shell = {
    dataset: { headerFocus: 'header' }, isConnected: true,
    style: {
      getPropertyValue: key => values.get(key) || '', getPropertyPriority: () => '',
      setProperty: (key, value) => values.set(key, value), removeProperty: key => values.delete(key),
    },
    querySelectorAll: () => [], querySelector: () => null,
    getBoundingClientRect: () => ({ height: shell.dataset.headerFocus === 'header' ? 120 : 72 }),
  };
  const frames = new Map();
  const draws = [];
  let id = 0;
  const requestAnimationFrame = callback => { frames.set(++id, callback); return id; };
  const cancelAnimationFrame = key => frames.delete(key);
  const api = {};
  const code = ts.transpileModule(`
    const DASHBOARD_HEADER_FLIP_SELECTORS='';
    const DASHBOARD_HEADER_FOCUS_DURATION_MS=180;
    let finishDashboardHeaderFocusFlip=null, dashboardHeaderNavResizePending=false;
    const fitDashboardHeaderNav=()=>{}, alignDashboardMobileHeaderLane=()=>{}, fitDashboardHeaderNavCopy=()=>{};
    const ${flip}; exports.flip=runDashboardHeaderFocusFlip;
  `, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function('document', 'window', 'requestAnimationFrame', 'cancelAnimationFrame', 'syncDashboardStageToLayout', 'exports', code)(
    { querySelector: () => shell }, { matchMedia: () => ({ matches: reducedMotion }) },
    requestAnimationFrame, cancelAnimationFrame,
    () => draws.push({ height: values.get('height'), flipping: shell.dataset.headerFocusFlipping }), api,
  );
  return { shell, draws, api, frames, tick(time) {
    const batch = [...frames.values()]; frames.clear(); batch.forEach(callback => callback(time));
  } };
}

test('closing draws each new layout immediately and includes restored final geometry', () => {
  const h = harness();
  h.api.flip(() => { h.shell.dataset.headerFocus = 'content'; });
  assert.equal(h.draws[0].height, '120px');
  h.tick(0); h.tick(90); h.tick(180);
  assert.equal(h.draws[2].height, '78px', 'mid-close canvas sees this frame’s eased height');
  assert.deepEqual(h.draws.at(-1), { height: undefined, flipping: undefined }, 'final draw follows inline cleanup');
  assert.equal(h.frames.size, 0);
});

test('reduced motion redraws the final layout without scheduling an animation', () => {
  const h = harness(true);
  h.api.flip(() => { h.shell.dataset.headerFocus = 'content'; });
  assert.deepEqual(h.draws, [{ height: undefined, flipping: undefined }]);
  assert.equal(h.frames.size, 0);
});
