"""Builds the public site into live/site. Run: python3 src/build_live.py
Then deploy from the live folder: netlify deploy --prod --no-build"""
import json,os,pathlib
from PIL import Image
R=pathlib.Path(__file__).resolve().parent.parent;S=R/"live/site";(S/"img").mkdir(parents=True,exist_ok=True)
SITE=os.environ.get("SITE","https://my-digital-present.netlify.app");o={}
for k in "cover place food movie song meme video pug owl dog penguins goat sloth hamster raccoon llama ducks bulldog parrot turtle squirrel bear kittens fox scream pearl monalisa wave mocker june wanderer syndics poker cavalier".split():
    g=R/"photos-gold"/(k+".png");g=next(p for p in (g,R/"photos-memes"/(k+".png"),R/"photos-art"/(k+".jpg")) if p.exists());im=Image.open(g).convert("RGB")
    if k=="cover":
        w=im.width;h=round(w*630/1200);y=(im.height-h)//2;im.crop((0,y,w,y+h)).resize((1200,630)).save(S/"img/share.jpg",quality=85)
    n=1600 if k in("cover","video") else 800;im.thumbnail((n,n));im.save(S/"img"/(k+".jpg"),quality=82,progressive=True);o[k]=f"/img/{k}.jpg"
def head(t,d,path,extra=""):
    return f'''<title>{t}</title>
<meta name="description" content="{d}">
<meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:type" content="website">
<meta property="og:image" content="{SITE}/img/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">{extra}'''
h=(R/"src/live.html").read_text().replace("/*PHOTOS*/{}",json.dumps(o)).replace("/*LIBRARY*/{}",json.dumps({a:c for a,c in json.loads((R/"src/library.json").read_text()).items() if a!="_base"},ensure_ascii=False).replace("</","<\\/"))
(S/"index.html").write_text(h.replace("<!--HEAD-->",head("Digital Present","Make a unique board that will be remembered, with songs, videos, memes, riddles and notes. Send it by link or email.","/",f'<link rel="canonical" href="{SITE}/">')))
(S/"b.html").write_text(h.replace("<!--HEAD-->",head("A present for you","Somebody made you a board. Open it.","/b/",'<meta name="robots" content="noindex,nofollow">')))
(S/"icon.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#cfa548"/><g fill="none" stroke="#2a1e0c" stroke-width="3"><path d="M14 30h36v22H14zM11 21h42v9H11zM32 21v31"/><path d="M32 21c-4-10-15-11-14-4 1 4 8 4 14 4zM32 21c4-10 15-11 14-4-1 4-8 4-14 4z"/></g></svg>')
print("built",S)
