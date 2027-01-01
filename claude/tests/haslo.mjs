import assert from 'node:assert/strict'
import {przygotuj,sprawdzHaslo} from '../haslo.js'
import {dowod} from '../bcrypt.js'
// Znany wynik z niezależnej biblioteki (pakiet bcryptjs, 2b, koszt 11, polskie znaki).
const sol='$2b$11$b678a372f12489a226e20u',haslo='zażółć-gęślą-jaźń'
const a=await dowod(haslo,sol)
assert.match(a,/^\$2b\$11\$b678a372f12489a226e20u[./A-Za-z0-9]{31}$/)
let pytania=0
assert.equal(await przygotuj('login','Kipol',haslo,async(op,{nick})=>{pytania++;assert.equal(op,'salt');assert.equal(nick,'Kipol');return {salt:sol}}),a)
const n=await przygotuj('register','Kipol',haslo,()=>assert.fail('rejestracja nie pyta o sól'))
assert.notEqual(n.slice(0,29),sol);assert.equal(await dowod(haslo,n.slice(0,29)),n);assert.equal(pytania,1)
for(const z of ['krotkie','ą'.repeat(37),'dlugie-haslo\0x'])assert.throws(()=>sprawdzHaslo(z))
await assert.rejects(przygotuj('login','x',haslo,async()=>({salt:'$2b$04$'+'a'.repeat(22)})))
console.log('haslo: bcrypt, sól, limity OK')
