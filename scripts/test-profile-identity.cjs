const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const api = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/profile-storage.ts', 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText, {exports:api, require:()=>({planningOwner:()=>null}), Set});
test('full name and display handle remain separate across shared hero readers',()=>{
 const profile={firstName:'Joey',lastName:'Bell',fullName:'Joey Bell',displayName:'joeyfit',username:'joeyfit',handle:'joeyfit'};
 assert.equal(api.getProfileDisplay(profile).name,'Joey Bell');
 const snapshot=api.readSharedProfileSnapshot({profileRecord:profile});
 assert.equal(snapshot.displayName,'Joey Bell');
 assert.equal(snapshot.username,'joeyfit');
});
test('legacy full names take priority over handles and old display names still work',()=>{
 assert.equal(api.getProfileDisplay({fullName:'Joey Bell',username:'joeyfit'}).name,'Joey Bell');
 assert.equal(api.getProfileDisplay({displayName:'Joey Bell'}).name,'Joey Bell');
});
