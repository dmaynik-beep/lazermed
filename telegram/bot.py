"""LaserMed Telegram menu. Python 3.10+, no external libraries."""
import getpass
import json
import os
import re
import time
from urllib.request import Request, urlopen
from urllib.error import HTTPError

SITE = 'https://lazermed-rybinsk.ru/'
PHONE = '+7 (920) 133-53-53'
ADDRESS = 'Рыбинск, Волжская набережная, 173, помещение II'
MAP = 'https://yandex.ru/maps/org/75281647731/'
BOOK = os.getenv('BOOKING_URL', 'https://n209638.yclients.ru/').strip()
NAME = os.getenv('BOT_USERNAME', 'LaserMedRybinskBot').strip().lstrip('@')

def link(text, url):
    return {'text': text, 'url': url}

def menu(message, booking=BOOK):
    if message.get('chat', {}).get('type') != 'private':
        return None
    if booking and not re.fullmatch(r'https://(?:[a-zA-Z0-9-]+\.)*yclients\.ru/[^\s]*', booking):
        raise ValueError('Проверьте ссылку YCLIENTS')
    rows = []
    if booking:
        rows.append([link('Записаться онлайн', booking)])
    rows.extend([
        [link('Цены на услуги', SITE+'prices.html')],
        [link('Лазерная эпиляция', SITE+'epilation.html')],
        [link('Косметология', SITE+'cosmetology.html')],
        [link('Дерматология и трихология', SITE+'trichology.html')],
        [link('Как добраться', MAP)]
    ])
    intro = ('Добро пожаловать в LaserMed!\n' if message.get('text','').startswith(('/start','/menu'))
             else 'Это автоматическое меню. Администратор не видит сообщения.\n')
    instruction = ('Нажмите «Записаться онлайн», выберите услугу и время. Завершите запись в YCLIENTS.'
                   if booking else 'Чтобы выбрать время, позвоните администратору.')
    return {'chat_id':message['chat']['id'], 'text':intro+'\n'+instruction+
            '\n\nАдминистратор  '+PHONE+'\n'+ADDRESS+
            '\n\nПожалуйста, не отправляйте сюда личные данные и медицинские документы.',
            'reply_markup':{'inline_keyboard':rows}}

def run():
    if not re.fullmatch(r'[A-Za-z0-9_]{2,29}bot', NAME, re.I):
        raise SystemExit('Укажите BOT_USERNAME нового бота.')
    menu({'chat':{'type':'private','id':1}})
    token = os.getenv('BOT_TOKEN') or getpass.getpass('Токен нового бота (ввод скрыт) > ')
    if not re.fullmatch(r'\d+:[\w-]+', token):
        raise SystemExit('Проверьте токен.')
    def api(method, **params):
        req = Request('https://api.telegram.org/bot'+token+'/'+method,
                      json.dumps(params).encode(), {'Content-Type':'application/json'})
        with urlopen(req, timeout=45) as response:
            result = json.load(response)
        if not result['ok']:
            raise RuntimeError('Telegram API')
        return result['result']
    if api('getMe')['username'].lower() != NAME.lower():
        raise SystemExit('Токен относится к другому боту.')
    if api('getWebhookInfo')['url']:
        raise SystemExit('У бота уже настроен webhook. Запуск отменён.')
    print('Меню запущено @'+NAME, flush=True)
    offset = 0
    while True:
        try:
            for update in api('getUpdates', offset=offset, timeout=30, allowed_updates=['message']):
                payload = menu(update.get('message', {}))
                if payload:
                    try:
                        api('sendMessage', **payload)
                    except HTTPError as error:
                        if error.code not in (400,403):
                            raise
                        print('Ответ не доставлен', error.code, flush=True)
                offset = update['update_id']+1
        except HTTPError as error:
            if error.code in (401,404,409):
                raise SystemExit('Проверьте токен и наличие второго процесса.')
            time.sleep(35 if error.code == 429 else 5)
        except (OSError, ValueError, RuntimeError):
            time.sleep(5)

if __name__ == '__main__':
    try:
        run()
    except Exception:
        raise SystemExit('Не удалось запустить бота. Проверьте конфигурацию и доступ к Telegram.') from None
