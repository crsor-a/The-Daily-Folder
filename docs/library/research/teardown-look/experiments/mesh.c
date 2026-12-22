#include <stdint.h>
#include <stdlib.h>
#include <string.h>
// vol[x + nx*(y + ny*z)], 0=air. outside = solid (room seen from inside).
// mode 0 geometry only, 1 material key (matkey), 2 full key (mat+shade)
// hidden=1: buried cells (this voxel solid and neighbour solid) may be covered by a quad.
// out: 10 int16 per quad: dir,slice,u,v,w,h,mat ; returns count
typedef uint8_t u8;
long greedy(const u8*vol,const int*N,const u8*keymap,int hidden,int maxlen,int16_t*out,long cap,long*faces){
  long nq=0,nf=0; long st[3]={1,N[0],(long)N[0]*N[1]};
  for(int a=0;a<3;a++){int b=(a+1)%3,c=(a+2)%3;int U=N[b],V=N[c];
    u8*m=malloc((long)U*V); u8*done=malloc((long)U*V);
    for(int s=-1;s<=1;s+=2) for(int k=0;k<N[a];k++){
      int nk=k+s; if(nk<0||nk>=N[a]) continue;
      int any=0;
      for(int v=0;v<V;v++)for(int u=0;u<U;u++){
        long i=k*st[a]+u*st[b]+v*st[c]; u8 x=vol[i],y=vol[i+s*st[a]];
        u8 r=0; if(x){ if(!y){r=keymap[x];any=1;nf++;} else r=255; } m[u+(long)U*v]=r;}
      if(!any) continue; memset(done,0,(long)U*V);
      for(int v=0;v<V;v++)for(int u=0;u<U;u++){long i=u+(long)U*v; u8 r=m[i]; if(!r||r==255||done[i])continue;
        // cell usable: same key not done, or hidden(255)
        #define OK(j) ((m[j]==r&&!done[j])||(hidden&&m[j]==255))
        int w=1; int lastreal=1; while(u+w<U&&w<maxlen&&OK(i+w)){ w++; if(m[i+w-1]==r) lastreal=w;} w=lastreal;
        int h=1,lh=1; while(v+h<V&&h<maxlen){int ok=1,real=0;for(int t=0;t<w;t++){long j=i+t+(long)U*h; if(!OK(j)){ok=0;break;} if(m[j]==r)real=1;} if(!ok)break;h++; if(real)lh=h;} h=lh;
        for(int q=0;q<h;q++)for(int t=0;t<w;t++)done[i+t+(long)U*q]=1;
        if(out&&nq<cap){int16_t*o=out+nq*8;o[0]=a*2+(s>0);o[1]=k;o[2]=u;o[3]=v;o[4]=w;o[5]=h;o[6]=r;o[7]=0;}
        nq++; }
    } free(m);free(done);} *faces=nf; return nq;}
