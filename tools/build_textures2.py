"""Tileable floor tile and garden soil for the open world.  usage: build_textures2.py outdir"""
import sys,numpy as np
from scipy import ndimage as ndi
sys.argv=[sys.argv[0],sys.argv[1]]
from build_textures import pn,ss,nrm,save
from PIL import Image
N=1024;S=(N,N);u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N)
def tile():
    # 2 x 2 glazed tiles with worn edges and dark grout
    T=2;fu=(u*T)%1;fv=(v*T)%1;ed=np.minimum(np.minimum(fu,1-fu),np.minimum(fv,1-fv));w=.018+.004*pn(S,9,9,51,3);g=ss(w,w+.012,ed);bev=ss(w,w+.05,ed)
    n=pn(S,5,5,52,5,.55);m=pn(S,40,40,53,3);cr=1-ss(0,.012,np.abs(pn(S,3,3,54,5,.5)));cr*=ss(.15,.6,pn(S,2,3,55,2));k=(np.floor(u*T)+2*np.floor(v*T)).astype(int);off=np.array([0,.05,-.03,.02])[k]
    c=(.84+.05*n+.02*m+off-.28*cr-.16*(1-ss(w,w+.09,ed)))*g+(1-g)*(.30+.06*m)
    h=.5*bev+.05*n+.012*m-.16*cr+.10*off
    col=np.clip(c,0,1)[...,None]*np.array([1.,.985,.955]);save(np.uint8(col*255),'tile.jpg',88);save(nrm(ndi.gaussian_filter(h,1.0,mode='wrap'),10),'tile_n.jpg',86)
def soil():
    a=pn(S,6,6,61,6,.6);b=pn(S,24,24,62,4);f=pn(S,120,120,63,3);p=ss(.25,.7,pn(S,34,34,64,2));r=np.random.default_rng(5);im=np.zeros(S);tone=np.zeros(S)
    for k in range(2600):   # blades, crumbs and bits of leaf pressed into the ground
        x,y=r.uniform(0,N,2);L=r.uniform(7,26);an=r.uniform(0,6.28);w=r.uniform(.7,1.9);t=np.linspace(-1,1,int(L*2));cx=(x+np.cos(an)*t*L+np.sin(an)*t*t*L*.25)%N;cy=(y+np.sin(an)*t*L-np.cos(an)*t*t*L*.25)%N;im[cy.astype(int)%N,cx.astype(int)%N]=1;tone[cy.astype(int)%N,cx.astype(int)%N]=r.uniform(.4,1.)
    bl=np.clip(ndi.gaussian_filter(im,1.1,mode='wrap')*3.2,0,1);tn=ndi.gaussian_filter(tone,1.1,mode='wrap')*3.2
    h=.45*a+.22*b+.10*f+.30*p+.34*bl;c=.52+.15*a+.10*b+.07*f+.12*p-.05*bl;moss=ss(-.1,.5,pn(S,5,5,66,4))[...,None]
    col=np.clip(c,0,1)[...,None]*((1-moss)*np.array([1.,.93,.82])+moss*np.array([.86,1.,.76]))+(np.clip(tn,0,1)*.20)[...,None]*np.array([.9,1.,.6])
    save(np.uint8(np.clip(col*1.25,0,1)*255),'soil.jpg',86);save(nrm(ndi.gaussian_filter(h,.9,mode='wrap'),6),'soil_n.jpg',84)
if __name__=='__main__':tile();soil()
