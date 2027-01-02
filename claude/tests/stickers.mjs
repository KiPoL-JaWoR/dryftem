// Words and looks offered in the garage stay within what the server lets through.
import assert from 'node:assert/strict'
import {allTexts,STYLES,isText,isStyle,stockSticker,fits} from '../src/vehicles/Stickers.js'
const wire=/^[\p{L}\p{N} #!+]{0,24}(\|[a-z]{1,10})?$/u
assert.equal(new Set(allTexts).size,allTexts.length)
for(const t of ['',...allTexts])for(const [s] of STYLES){assert.match(t+(s?'|'+s:''),wire);assert.ok(isText(t)&&isStyle(s))}
assert.ok(!isText('obcy napis')&&!isStyle('obcy'))
assert.equal(stockSticker({taxi:true}),'DRIFT TAXI');assert.equal(stockSticker({police:true}),'');assert.equal(stockSticker({turbo:true}),'SZERSZEŃ MAŃKA')
assert.ok(fits('MANDA','gold')&&!fits('MANDA','tape')&&fits('ASPAL','tape'))
console.log('PASS stickers')
