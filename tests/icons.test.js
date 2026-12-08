const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
test('content and navigation icon mappings use the correct local assets',()=>{
 const app=fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
 const css=fs.readFileSync(path.join(__dirname,'../public/style.css'),'utf8');
 assert.match(app,/songs:\{title:'آهنگ‌ها',icon:'lyrics'/);
 assert.match(app,/lessons:\{title:'درس‌ها',icon:'notes'/);
 assert.match(app,/comments:\{title:'کامنت‌ها',icon:'message-circle'/);
 assert.match(app,/android:\{title:'تنظیمات اندروید',icon:'smartphone'/);
 for(const [,url] of css.matchAll(/url\(['"]?(\/icons\/[^)'"?]+\.svg)/g))assert.ok(fs.existsSync(path.join(__dirname,'../public',url)),url);
});
