const crypto=require('node:crypto');
// Cursor is tied to target and visible snapshot; mutations require restart.
function paginateComments(items,targetId,params){
 const limits=params.getAll('limit'),cursors=params.getAll('cursor');
 if(!limits.length&&!cursors.length)return items;
 if(params.getAll('targetId').length!==1||limits.length!==1||cursors.length>1||!/^[1-9]\d{0,2}$/.test(limits[0])||Number(limits[0])>100)return {status:400,error:'حد صفحه باید عددی از ۱ تا ۱۰۰ باشد'};
 const limit=Number(limits[0]),version=crypto.createHash('sha256').update(JSON.stringify([targetId,items])).digest('hex');let offset=0;
 if(cursors.length){const match=/^([a-f0-9]{64})\.([1-9]\d{0,14})$/.exec(cursors[0]);if(!match)return {status:400,error:'نشانگر صفحه نامعتبر است'};if(match[1]!==version)return {status:409,error:'کامنت‌ها تغییر کرده‌اند؛ از صفحه اول شروع کنید'};offset=Number(match[2]);if(!Number.isSafeInteger(offset)||offset>=items.length)return {status:400,error:'نشانگر صفحه نامعتبر است'}}
 const page=items.slice(offset,offset+limit),next=offset+page.length;
 return {items:page,nextCursor:next<items.length?`${version}.${next}`:null};
}
module.exports={paginateComments};
