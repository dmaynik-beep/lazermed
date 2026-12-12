import unittest
from bot import menu
class Test(unittest.TestCase):
    msg={'chat':{'id':13,'type':'private'},'text':'/start website'}
    def test_phone(self):
        reply=menu(self.msg,'')
        self.assertIn('133-53-53',reply['text'])
        rows = reply['reply_markup']['inline_keyboard']
        self.assertEqual(len(rows),5)
        self.assertEqual(rows[3], [{'text':'Дерматология и трихология','url':'https://lazermed-rybinsk.ru/trichology.html'}])
    def test_booking(self):
        url='https://n123.yclients.ru/'
        self.assertEqual(menu(self.msg,url)['reply_markup']['inline_keyboard'][0][0]['url'],url)
    def test_invalid(self):
        with self.assertRaises(ValueError):
            menu(self.msg,'https://yclients.ru.example.org/')
    def test_group(self):
        self.assertIsNone(menu({'chat':{'type':'group'}}))
    def test_privacy(self):
        self.assertNotIn('secret',str(menu(dict(self.msg,text='secret'),'')))
