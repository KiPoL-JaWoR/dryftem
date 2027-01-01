// Hasło nie opuszcza przeglądarki. Serwer dostaje wynik bcrypt policzony z solą konta.
import {dowod,nowaSol} from './bcrypt.js?v=303'
export function sprawdzHaslo(haslo){
 if(haslo.length<12||new TextEncoder().encode(haslo).length>72||haslo.includes('\0'))throw Error('Hasło musi mieć co najmniej 12 znaków i maksymalnie 72 bajty.')
}
// pytaj: zapytanie do serwera kont. Logowanie potrzebuje soli z serwera, nowe hasło dostaje własną.
export async function przygotuj(op,nick,haslo,pytaj){
 sprawdzHaslo(haslo)
 const sol=op==='login'?(await pytaj('salt',{nick})).salt:nowaSol()
 if(!/^\$2b\$11\$[./A-Za-z0-9]{22}$/.test(sol))throw Error('Błąd serwera profili.')
 return dowod(haslo,sol)
}
