import assert from 'node:assert/strict'
import {createHash,createHmac} from 'node:crypto'
import {przygotuj,sprawdzHaslo} from '../haslo.js'
import {dowod} from '../bcrypt.js'
// Znany wynik z niezależnej biblioteki (pakiet bcryptjs, 2b, koszt 11, polskie znaki).
const sol='$2b$11$b678a372f12489a226e20u',haslo='zażółć-gęślą-jaźń'
const a=await dowod(haslo,sol)
assert.match(a,/^\$2b\$11\$b678a372f12489a226e20u[./A-Za-z0-9]{31}$/)
const nonce='ab'.repeat(16);let pytania=0
const l=await przygotuj('login',' Żółw ',haslo,async(op,{nick})=>{pytania++;assert.equal(op,'salt');assert.equal(nick,' Żółw ');return {salt:sol,nonce}})
// Odtworzenie po stronie serwera, niezależnie od kodu gry.
const klucz=createHash('sha256').update(a).digest('hex'),blok=n=>createHmac('sha256',klucz).update(n+':'+nonce+':żółw').digest()
const m=Buffer.concat([blok(1),blok(2)]);assert.equal(Buffer.from(l.proof,'hex').map((x,i)=>x^m[i]).toString(),a)
assert.ok(!JSON.stringify(l).includes(a.slice(29))&&!('password' in l))
const n=await przygotuj('register','Kipol',haslo,()=>assert.fail('rejestracja nie pyta o sól'))
assert.match(n.verifier,/^\$2b\$11\$[./A-Za-z0-9]{22}[0-9a-f]{64}$/);assert.equal(pytania,1)
assert.equal(createHash('sha256').update(await dowod(haslo,n.verifier.slice(0,29))).digest('hex'),n.verifier.slice(29))
for(const z of ['krotkie','ą'.repeat(37),'dlugie-haslo\0x'])assert.throws(()=>sprawdzHaslo(z))
for(const o of [{salt:'$2b$04$'+'a'.repeat(22),nonce},{salt:sol}])await assert.rejects(przygotuj('login','x',haslo,async()=>o))
console.log('haslo: bcrypt, jednorazowe logowanie, limity OK')
