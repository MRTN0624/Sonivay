import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyPassword,credentials,token} from '../server/auth.js';
import {readConfig} from '../server/config.js';
test('malformed stored hashes fail safely',async()=>{for(const h of [null,'','bad','a:b'])assert.equal(await verifyPassword('password',h),false);});
test('production origin must be HTTPS and canonical',()=>{for(const PUBLIC_ORIGIN of ['http://example.com','https://example.com/path','https://example.com/'])assert.throws(()=>readConfig({NODE_ENV:'production',PUBLIC_ORIGIN}));assert.equal(readConfig({NODE_ENV:'production',PUBLIC_ORIGIN:'https://example.com'}).publicOrigin,'https://example.com');});
test('invalid tokens and oversized passwords rejected',()=>{assert.equal(token({headers:{cookie:'sonivay_session='+ 'a'.repeat(65)}}),undefined);assert.equal(credentials({username:'valid',password:'a'.repeat(129)}),null);});
