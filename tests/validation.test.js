import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateMessage,validatePortfolio,validateMedia} from '../backend/validation.js';
const data=JSON.parse(readFileSync(new URL('../frontend/content.json',import.meta.url)));
test('seed content is valid',()=>assert.deepEqual(validatePortfolio(data),data));
test('rejects dangerous URLs',()=>assert.throws(()=>validatePortfolio({...data,profile:{...data.profile,github:'javascript:alert(1)'}})));
test('rejects missing titles',()=>assert.throws(()=>validatePortfolio({...data,projects:[{}]})));
test('ignores unexpected properties',()=>assert.equal(validatePortfolio({...data,admin:true}).admin,undefined));
test('accepts valid message',()=>assert.equal(validateMessage({name:'Test',email:'test@example.com',message:'Hello, this is a test.'}).name,'Test'));
test('rejects invalid contact',()=>assert.throws(()=>validateMessage({name:'Test',email:'invalid',message:'hello'})));

test('accepts a local uploaded media link',()=>assert.equal(validatePortfolio({...data,profile:{...data.profile,resume:'/api/media/1234567890abcdef12345678'}}).profile.resume,'/api/media/1234567890abcdef12345678'));
test('rejects arbitrary local links',()=>assert.throws(()=>validatePortfolio({...data,profile:{...data.profile,resume:'/api/admin/messages'}})));
test('checks media magic bytes',()=>assert.throws(()=>validateMedia(Buffer.from('<script>bad</script>'),'image/png')));
test('accepts PDF signature',()=>assert.equal(validateMedia(Buffer.from('%PDF-1.4'),'application/pdf').length,8));
test('rejects oversized uploads',()=>assert.throws(()=>validateMedia(Buffer.alloc(2*1024*1024+1),'application/pdf')));

test('rejects unsafe project gallery links',()=>assert.throws(()=>validatePortfolio({...data,projects:[{...data.projects[0],gallery:'javascript:alert(1)'}]})));
test('rejects overly long contact subject',()=>assert.throws(()=>validateMessage({name:'Test',email:'test@example.com',subject:'x'.repeat(161),message:'A valid message here'})));
