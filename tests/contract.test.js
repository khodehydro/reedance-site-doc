const {test}=require('node:test');const assert=require('node:assert/strict');const validator=require('../contract-validator.cjs');
const lesson=require('../contracts/fixtures/lesson.json'),draft=require('../contracts/fixtures/quiet-step.rddraft.json');
test('pinned Studio v1 validators check structure, identifiers and timing',()=>{
 assert.equal(validator.validateDraftStructure(draft).length,0);assert.equal(validator.validateContentSemantics(draft).filter(i=>i.severity==='error').length,0);
 assert.equal(validator.validateLessonStructure(lesson).length,0);assert.equal(validator.validateLessonSemantics(lesson,lesson.media.audio.durationMs,lesson.media.audio.sha256).filter(i=>i.severity==='error').length,0);
 const broken=structuredClone(lesson);broken.lyrics.push({...broken.lyrics[0]});assert.ok(validator.validateLessonSemantics(broken,broken.media.audio.durationMs,broken.media.audio.sha256).some(i=>i.severity==='error'));
 const invalid=structuredClone(draft);delete invalid.lyrics;assert.ok(validator.validateDraftStructure(invalid).length);
});
