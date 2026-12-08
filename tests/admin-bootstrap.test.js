const {test}=require('node:test');const assert=require('node:assert/strict');const {existingUserSetupMode}=require('../admin-bootstrap');
test('existing user can bootstrap owner only if there is no owner',()=>{
 const ordinary={id:'1',role:'user'},editor={id:'2',role:'content_manager'},owner={id:'3',role:'owner'};
 assert.equal(existingUserSetupMode([ordinary],ordinary),'promote');
 assert.equal(existingUserSetupMode([editor],editor),'promote');
 assert.equal(existingUserSetupMode([ordinary,owner],ordinary),'denied');
 assert.equal(existingUserSetupMode([editor,owner],editor),'password');
 assert.equal(existingUserSetupMode([owner],owner),'password');
});
