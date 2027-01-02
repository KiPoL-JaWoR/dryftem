// Hasło ani wynik bcrypt nie opuszczają przeglądarki. Przy logowaniu serwer dostaje wynik zakryty
// jednorazowym kluczem, więc zapisane lub podsłuchane żądanie nie zadziała drugi raz.
import {dowod,nowaSol} from './bcrypt.js?v=303'
export function sprawdzHaslo(haslo){
 if(haslo.length<12||new TextEncoder().encode(haslo).length>72||haslo.includes('\0'))throw Error('Hasło musi mieć co najmniej 12 znaków i maksymalnie 72 bajty.')
}
const enc=new TextEncoder(),hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
const skrot=async v=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(v))))
// Ten sam wzór ma src/konta.js na serwerze.
async function maska(klucz,nonce,handle){
 const k=await crypto.subtle.importKey('raw',enc.encode(klucz),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 const blok=async n=>new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(n+':'+nonce+':'+handle)))
 return new Uint8Array([...await blok(1),...await blok(2)]).slice(0,60)
}
// pytaj: zapytanie do serwera kont. Zwraca pola do wysłania zamiast hasła.
export async function przygotuj(op,nick,haslo,pytaj){
 sprawdzHaslo(haslo)
 if(op!=='login'&&op!=='delete'){
  const wynik=await dowod(haslo,nowaSol())
  return {verifier:wynik.slice(0,29)+await skrot(wynik)}
 }
 const {salt,nonce}=await pytaj('salt',{nick,for:op})
 if(!/^\$2b\$11\$[./A-Za-z0-9]{22}$/.test(salt)||!/^[0-9a-f]{32}$/.test(nonce))throw Error('Błąd serwera profili.')
 const wynik=await dowod(haslo,salt),m=await maska(await skrot(wynik),nonce,nick.trim().normalize('NFC').toLowerCase())
 return {nonce,proof:hex(m.map((x,i)=>x^wynik.charCodeAt(i)))}
}
