from pathlib import Path
import json,urllib.request,concurrent.futures,re
root=Path.cwd(); dest=root/'assets/svgl';dest.mkdir(exist_ok=True)
cat=json.loads((root/'assets/svgl-catalog.json').read_text(encoding='utf-8-sig'))
rows=[('Gmail','https://mail.google.com/','Gmail'),('Yahoo','https://mail.yahoo.com/','Yahoo'),('Proton Mail','https://mail.proton.me/','Proton Mail'),('Facebook','https://www.facebook.com/','Facebook'),('Instagram','https://www.instagram.com/','Instagram'),('X','https://x.com/','X (formerly Twitter)'),('LinkedIn','https://www.linkedin.com/','LinkedIn'),('Android Messages','https://messages.google.com/web/','googlemessages'),('AOL','https://mail.aol.com/','aol'),('iCloud','https://www.icloud.com/mail/','Apple'),('ChatGPT','https://chatgpt.com/','OpenAI'),('Claude AI','https://claude.ai/','Claude AI'),('Discord','https://discord.com/app','Discord'),('Duolingo','https://www.duolingo.com/','duolingo'),('Evernote','https://www.evernote.com/client/web','evernote'),('Google','https://mail.google.com/','Google'),('Microsoft','https://outlook.live.com/mail/','Microsoft'),('Microsoft Teams','https://teams.microsoft.com/','Microsoft Teams'),('Notion','https://www.notion.so/','Notion'),('Outlook','https://outlook.live.com/mail/','Microsoft Outlook'),('Pinterest','https://www.pinterest.com/','Pinterest'),('Reddit','https://www.reddit.com/','Reddit'),('Slack','https://app.slack.com/','Slack'),('Snapchat','https://web.snapchat.com/','Snapchat'),('Telegram','https://web.telegram.org/','Telegram'),('TikTok','https://www.tiktok.com/','TikTok'),('Trello','https://trello.com/','Trello'),('WeChat','https://web.wechat.com/','wechat'),('WhatsApp','https://web.whatsapp.com/','WhatsApp'),('YouTube','https://www.youtube.com/','YouTube'),('Zoom','https://app.zoom.us/wc/','Zoom')]
def fetch(row):
 name,url,title=row; slug=re.sub('[^a-z0-9]+','-',name.lower()); item=next((x for x in cat if x['title']==title),None)
 source=item['route'] if item else 'https://cdn.jsdelivr.net/npm/simple-icons@11/icons/'+title.lower()+'.svg'
 if name=='Yahoo':source='https://cdn.jsdelivr.net/npm/simple-icons@8/icons/yahoo.svg'
 if isinstance(source,dict):source=source['light']
 
 if (dest/(slug+'.svg')).exists():data=(dest/(slug+'.svg')).read_text(encoding='utf-8')
 else:
  try:data=urllib.request.urlopen(urllib.request.Request(source,headers={'User-Agent':'Mozilla/5.0'}),timeout=35).read().decode()
  except Exception as e:
   print(name,source,str(e),flush=True);raise
 assert '<svg' in data and not re.search(r'<script|<foreignObject|onload=',data,re.I)
 if not item:
  colors={'Yahoo':'6001D2','Android Messages':'1A73E8','AOL':'3399FF','Duolingo':'58CC02','Evernote':'00A82D','WeChat':'07C160'}
  data=re.sub(r'(<svg[^>]*?) fill="[^"]*"',r'\1',data)
  data=data.replace('<svg ','<svg fill="#'+colors.get(name,'555555')+'" ',1)
 (dest/(slug+'.svg')).write_text(data,encoding='utf-8')
 return {'id':name,'name':'Yahoo Mail' if name=='Yahoo' else 'Apple iCloud' if name=='iCloud' else name,'url':url,'icon':'../assets/svgl/'+slug+'.svg','source':source,'provider':'SVGL' if item else 'Simple Icons'}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
 results=list(ex.map(fetch,rows))
(root/'assets/service-catalog.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
print('Downloaded',len(results),'verified SVGs;',sum(x['provider']=='SVGL' for x in results),'from SVGL')



