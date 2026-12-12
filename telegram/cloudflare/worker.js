// Cloudflare Workers module. Store BOT_TOKEN and temporary SETUP_KEY as secrets.
// Set PUBLIC_URL to the exact production https://...workers.dev origin.
// Stop polling, visit /setup, activate, check /start and remove SETUP_KEY.
// To roll back, restore SETUP_KEY, disconnect here, then restart local polling.
const site = 'https://lazermed-rybinsk.ru/'
const rows = [
  ['Записаться онлайн', 'https://n209638.yclients.ru/'],
  ['Цены на услуги', site+'prices.html'],
  ['Лазерная эпиляция', site+'epilation.html'],
  ['Косметология', site+'cosmetology.html'],
  ['Дерматология и трихология', site+'trichology.html'],
  ['Как добраться', 'https://yandex.ru/maps/org/75281647731/']
].map(([text,url])=>[{text,url}])
const reply = (s,status=200,html=false) => new Response(s,{status,headers:{
  'Content-Type':(html?'text/html':'text/plain')+'; charset=utf-8',
  'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'"
}})
async function digest(s) {
  const b = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
  return Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
}
export default {
 async fetch(req,env) {
  try {
   const u = new URL(req.url)
   const base = (env.PUBLIC_URL||'').trim().replace(/\/$/,'')
   if(!env.BOT_TOKEN || base!==u.origin || !/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(base)) return reply('Проверьте настройки.',503)
   const secret = await digest('LaserMed webhook '+env.BOT_TOKEN)
   const hook=base+'/telegram'
   if(u.pathname==='/setup' && env.SETUP_KEY?.length>=24){
    if(req.method==='GET') return reply('<meta charset=utf-8><title>LaserMed</title><h2>LaserMed | Рыбинск</h2><form method=post>Код настройки SETUP_KEY <input type=password name=key required autocomplete=off><p><button name=action value=connect>Подключить Telegram</button> <button name=action value=disconnect>Отключить облако</button></p></form>',200,true)
    if(req.method!=='POST'||req.headers.get('Origin')!==base) return reply('Forbidden',403)
    const form=await req.formData()
    if(await digest(form.get('key')||'')!==await digest(env.SETUP_KEY)) return reply('Forbidden',403)
    async function api(method,body={}){
     const result=await (await fetch('https://api.telegram.org/bot'+env.BOT_TOKEN+'/'+method,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
     })).json()
     if(!result.ok) throw Error()
     return result.result
    }
    if((await api('getMe')).username.toLowerCase()!=='lasermedrybinskbot') return reply('Ключ другого бота.',409)
    const current=(await api('getWebhookInfo')).url
    if(current && current!==hook) return reply('Уже подключён другой адрес.',409)
    const action=form.get('action')
    if(action==='connect') await api('setWebhook',{url:hook,secret_token:secret,allowed_updates:['message'],drop_pending_updates:false})
    else if(action==='disconnect') await api('deleteWebhook',{drop_pending_updates:false})
    else return reply('Bad request',400)
    if((await api('getWebhookInfo')).url!==(action==='connect'?hook:'')) return reply('Проверьте подключение.',502)
    return reply(action==='connect'?'Адрес подключён. Проверьте /start в Telegram.':'Облако отключено.')
   }
   if(u.pathname!=='/telegram'||req.method!=='POST') return reply('Not found',404)
   if(req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==secret) return reply('Forbidden',403)
   const {message:m}=await req.json()
   if(m?.chat?.type!=='private'||m.from?.is_bot) return reply('OK')
   const intro=/^\/(start|menu)(\s|@|$)/.test(m.text||'')?'Добро пожаловать в LaserMed!':'Это автоматическое меню. Администратор не видит сообщения.'
   const text=intro+'\n\nНажмите «Записаться онлайн», выберите услугу и время. Завершите запись в YCLIENTS.\n\nАдминистратор +7 (920) 133-53-53\nРыбинск, Волжская набережная, 173, помещение II\n\nПожалуйста, не отправляйте сюда личные данные и медицинские документы.'
   return Response.json({method:'sendMessage',chat_id:m.chat.id,text,reply_markup:{inline_keyboard:rows}})
  } catch {return reply('Ошибка обработки.',502)}
 }
}
