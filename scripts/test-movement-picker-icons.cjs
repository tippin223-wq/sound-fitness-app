const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('every canonical movement has its own picker icon',()=>{
 const definitions=fs.readFileSync('lib/training/coreMovementPatternCards.ts','utf8').split('const RAW_CORE_MOVEMENT_PATTERN_CARD_DEFINITIONS = [')[1];
 const ids=[...definitions.matchAll(/id: "(core-[^"]+)"/g)].map(match=>match[1]);
 const iconSource=fs.readFileSync('components/dashboard/movementPickerIcons.ts','utf8');const icons=[...iconSource.matchAll(/'(core-[^']+)':(\w+)/g)];
 assert.equal(ids.length,45);assert.deepEqual(new Set(icons.map(match=>match[1])),new Set(ids));assert.equal(new Set(icons.map(match=>match[2])).size,45);
});
