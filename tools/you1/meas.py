import json,sys,numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation as dil
d=sys.argv[1]
spr=np.array(Image.open('assets/sprites_atlas.png').convert('RGBA'))
def lum(a):
    c=a/255.; c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); return c@np.array([.2126,.7152,.0722])
cr=lambda a,b:(max(a,b)+.05)/(min(a,b)+.05)
for nm in ['desk','phone']:
    j=json.load(open(f'{d}/{nm}.json')); x0,y0=int(j['you'][0]),round(j['you'][1])
    cell=spr[0:32,0:32,3]>127   # facing right, standing, kaymuse row
    m=np.zeros((208,416),bool); m[y0:y0+32,x0:x0+32]=cell
    r1=dil(m,np.ones((3,3))); r3=dil(m,np.ones((3,3)),iterations=3); r8=dil(m,np.ones((3,3)),iterations=8)
    fl=np.zeros_like(m); fl[16+82:16+110,33:46]=True
    near=r8&~r3&fl
    far=np.zeros_like(m); far[16+114:16+124,70:140]=False
    for o in '0ABC':
        im=np.array(Image.open(f'{d}/{nm}_{o}.png').convert('RGB'))
        xs=((j['l']+(np.arange(416)+.5)*j['k'])*j['dpr']).astype(int); ys=((j['t']+(np.arange(208)+.5)*j['k'])*j['dpr']).astype(int)
        g=im[ys][:,xs]; L=lum(g)
        if o=='0': Lf0=np.median(L[near])
        F=np.median(L[near]); B=np.median(L[m]); R=np.median(L[r1&~m])
        fig=r3; pc=np.maximum(L,Lf0)+.05; pc=pc/(np.minimum(L,Lf0)+.05)
        near3=(np.maximum(L,F)+.05)/(np.minimum(L,F)+.05)
        blue=(g[:,:,2].astype(int)-g[:,:,0]>90); blue[:,:65]=False; blue[:,100:]=False; blue[:50]=False; blue[90:]=False
        print(nm,o,f"floor {F:.4f} body {B:.4f} body/floor {cr(B,F):.2f} rim/floor {cr(R,F):.2f} share of figure+rim >=3:1 {100*(near3[fig]>=3).mean():.0f}% (px {int((near3[fig]>=3).sum())}) | lit floor vs dark floor {cr(F,Lf0):.2f} | blue vs dark floor {cr(np.median(L[blue]),Lf0):.2f} n{blue.sum()}", end='')
        if o=='C': t=np.zeros_like(m); t[48+12:48+26,12:38]=True; gold=(g[:,:,0]>180)&(g[:,:,2]<120)&(np.arange(208)[:,None]<85)&(np.arange(416)[None,:]<45); print(' tag/floor',round(cr(L[gold].mean(),Lf0),2),'n',gold.sum(),end='')
        print()
