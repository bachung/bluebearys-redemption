"""Tileable floor tile for the open world.  usage: build_textures2.py outdir"""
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
if __name__=='__main__':tile()
