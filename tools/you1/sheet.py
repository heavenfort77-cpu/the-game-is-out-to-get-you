import sys
from PIL import Image,ImageDraw,ImageFont
d,out=sys.argv[1],sys.argv[2]
fb='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda n:ImageFont.truetype(fb,n)
lab={'0':('NOW','cloak 1.2 : 1 against the floor, outline 9.3'),'A':('1  LIGHT','cloak 1.7 : 1, outline 4.5 (floor lit, always)'),'B':('2  RIM','cloak 1.2, outline 9.3, over twice as much of it'),'C':('3  TAG','cloak 1.2, tag 5.6 : 1 (first 3 s of a chamber)')}
W=1272; im=Image.new('RGB',(W,2700),(18,16,24)); g=ImageDraw.Draw(im); y=14
for nm,title,crop,size in (('desk','DESKTOP  (1280 x 720, real pixels)',(0,40,624,560),(624,520)),('phone','PHONE, LANDSCAPE  (844 x 390)',(0,0,1300,1026),(624,492))):
    g.text((12,y),title,font=F(28),fill=(255,224,138)); y+=44
    for i,o in enumerate('0ABC'):
        x=8+(i%2)*632
        p=Image.open(f'{d}/{nm}_{o}.png').convert('RGB').crop(crop)
        if p.size!=size: p=p.resize(size,Image.LANCZOS)
        g.text((x+4,y),lab[o][0],font=F(30),fill=(255,255,255)); g.text((x+4,y+38),lab[o][1],font=F(19),fill=(200,190,215))
        im.paste(p,(x,y+68))
        if i%2: y+=68+size[1]+16
    y+=10
im=im.crop((0,0,W,y)); im.save(out); print(im.size)
