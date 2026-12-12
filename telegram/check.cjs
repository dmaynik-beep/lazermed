const vm=require('vm'), assert=require('node:assert'), js=require('fs').readFileSync('booking.js','utf8')
for(const mobile of [true,false]) for(const active of [true,false]) for(const label of ['Записаться','Позвонить']){
 let handled=false,links=[],goal
 function el(){return {style:{},focus(){},appendChild(){},querySelector:el,insertBefore(a){links.push(a)},addEventListener(k,f){this[k]=f}}}
 let document={...el(),head:el(),body:el(),createElement:el}
 vm.runInNewContext(active?js:js.replace("telegramName='LaserMedRybinskBot', bookingUrl='https://n209638.yclients.ru/'","telegramName='', bookingUrl=''"),{document,window:{matchMedia:()=>({matches:mobile}),ym:(a,b,c)=>goal=c},navigator:{userAgent:''}})
 document.click({target:{closest:()=>({textContent:label})},preventDefault(){handled=true}})
 assert.equal(handled,!mobile||(active&&label==='Записаться'))
 assert.equal(links.length,handled&&active?2:0)
 if(links.length){assert.equal(links[0].href,'https://n209638.yclients.ru/');assert.equal(links[1].href,'https://t.me/LaserMedRybinskBot?start=website');links[0].click();assert.equal(goal,'booking_yclients');links[1].click();assert.equal(goal,'booking_telegram')}
}
console.log('8 passed')
