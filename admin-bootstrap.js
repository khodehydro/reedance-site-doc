// Bootstrap decisions are only used by the interactive, local setup command.
const ADMIN_ROLES=new Set(['owner','content_manager','teacher','comment_manager']);
function existingUserSetupMode(users,user){
 if(!users.some(u=>u.role==='owner') && user.role!=='owner')return 'promote';
 return ADMIN_ROLES.has(user.role)?'password':'denied';
}
module.exports={existingUserSetupMode};
