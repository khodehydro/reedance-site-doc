// Build lookup indexes once per snapshot, preserving the existing projection's
// first-match and timestamp tie-breaking semantics, including legacy records.
function projectCatalog(db) {
  const items = db.items || [];
  const byType = new Map();
  const datesById = new Map();
  for (let position = 0; position < items.length; position++) {
    const item = items[position];
    let typeIndex = byType.get(item.type);
    if (!typeIndex) byType.set(item.type, typeIndex = new Map());
    if (!typeIndex.has(item.id)) typeIndex.set(item.id, item);
    const date = Date.parse(item.updatedAt);
    if (!Number.isFinite(date)) continue;
    const old = datesById.get(item.id);
    if (!old || date > old.date) datesById.set(item.id, {date, value:item.updatedAt, position});
  }
  return (db.readyContent || []).filter(item => item.status === 'published').map(item => {
    const artist = byType.get('artists')?.get(item.artistId);
    const album = byType.get('albums')?.get(item.albumId);
    const season = byType.get('seasons')?.get(item.seasonId);
    const candidates = [...new Set([item.artistId, item.albumId, item.seasonId])]
      .map(id => datesById.get(id)).filter(Boolean).sort((a,b) => a.position - b.position);
    let updatedAt = item.updatedAt;
    for (const candidate of candidates) if (!(Date.parse(updatedAt) >= candidate.date)) updatedAt = candidate.value;
    const access = item.access || 'free';
    return {kind:item.kind, contentId:item.contentId, ...(item.kind==='song'&&item.songId&&item.packageSha256&&item.packageVersion?{songId:item.songId,packageSha256:item.packageSha256,packageVersion:item.packageVersion,...(Number.isSafeInteger(item.packageSizeBytes)&&item.packageSizeBytes>0?{packageSizeBytes:item.packageSizeBytes}:{})}:{}), ...(item.kind==='reetalk'&&item.dialogueId&&item.categoryId&&item.packageSha256&&item.packageVersion&&item.packageSizeBytes?{dialogueId:item.dialogueId,categoryId:item.categoryId,packageSha256:item.packageSha256,packageVersion:item.packageVersion,packageSizeBytes:item.packageSizeBytes}:{}), commentTargetId:item.id, ...(item.artistId?{artistId:item.artistId}:{}), ...(item.albumId?{albumId:item.albumId}:{}), ...(item.seasonId?{seasonId:item.seasonId}:{}), language:item.language, title:item.title,
      artist:artist?.title || item.artist || '', album:album?.title || '', season:season?.title || '', access,
      packageUrl:access === 'free' ? item.packageUrl : null, imageUrl:item.imageUrl, updatedAt};
  });
}
module.exports = { projectCatalog };
