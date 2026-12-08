// Build an intentionally incomplete lesson from an immutable Studio draft. Timing
// and missing credits are left unset for the operator; this is not publication.
const contract=require('./contract-validator.cjs');
function convertDraft(draft,audio,storyAudio){
 const errors=contract.validateDraftStructure(draft).filter(x=>x.severity==='error');if(errors.length)throw Error('فایل draft معتبر نیست: '+errors.slice(0,5).map(e=>`${e.path}: ${e.message}`).join('؛ '));
 const audioMeta=(info,prefix)=>({path:`${prefix}.${info.extension}`,mimeType:info.mimeType,durationMs:info.durationMs,sha256:info.sha256});
 if(!audio||!['mp3','wav','m4a'].includes(audio.extension))throw Error('فایل صوتی آهنگ لازم است');
 const lesson={schemaVersion:1,songId:draft.songId,targetLanguage:draft.targetLanguage,locale:draft.locale,title:draft.title,artist:draft.artist||'',level:draft.level||'A1',credits:structuredClone(draft.credits||{}),media:{audio:audioMeta(audio,'audio')},lyrics:structuredClone(draft.lyrics),vocabulary:structuredClone(draft.vocabulary),grammar:structuredClone(draft.grammar),idioms:structuredClone(draft.idioms),sentences:structuredClone(draft.sentences),vocabularyTables:structuredClone(draft.vocabularyTables),questions:structuredClone(draft.questions)};
 for(const key of ['disclaimerFa','disclaimerEn','idAliases'])if(draft[key]!==undefined)lesson[key]=structuredClone(draft[key]);
 if(storyAudio)lesson.media.storyAudio=audioMeta(storyAudio,'story');
 if(draft.story){const pages=[];for(const page of draft.story.pages){const lines=page.lines.map(line=>({text:line.text,...(line.translationFa?{meaningFa:line.translationFa}:{}),...(line.translationEn?{meaningEn:line.translationEn}:{}),...(line.tokens?.length?{words:line.tokens.map(t=>({text:t.surface,meaningFa:t.translationFa,meaningEn:t.translationEn}))}:{})}));for(let i=0;i<lines.length;i+=12)pages.push({lines:lines.slice(i,i+12)})}lesson.story={title:draft.story.title,pages}}
 // Studio's lesson contract disallows empty synonym/antonym collections.
 for(const w of lesson.vocabulary)for(const k of ['synonyms','antonyms'])if(Array.isArray(w[k])&&!w[k].length)delete w[k];
 for(const g of lesson.grammar)if(Array.isArray(g.lineIds)&&!g.lineIds.length)delete g.lineIds;
 return lesson;
}
module.exports={convertDraft};
