// Inlines ../sfx.js into the audition page -> ../audition.html
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'audition_src.html'), 'utf8');
const sfx = fs.readFileSync(path.join(__dirname, '..', 'sfx.js'), 'utf8');
if (!src.includes('/*@@SFX@@*/')) throw new Error('marker missing');
fs.writeFileSync(path.join(__dirname, '..', 'audition.html'), src.split('/*@@SFX@@*/').join(sfx));
console.log('audition.html written', fs.statSync(path.join(__dirname, '..', 'audition.html')).size, 'bytes');
