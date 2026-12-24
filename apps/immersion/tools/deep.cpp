// ABYSS. Procedural volumetric light plates, 8 s at 24 fps. Build with g++ -O3 -fopenmp.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <algorithm>
using namespace std;
const int W=960,H=540;
constexpr float tau=6.283185307f;
struct RGB{float r,g,b;};
thread_local RGB im[H][W];
unsigned char out[8][H][W][3];
float rnd(unsigned n){n=(n^61)^(n>>16);n*=9;n^=n>>4;n*=0x27d4eb2d;n^=n>>15;return (n%65536)/65536.f;}
void light(float x,float y,float z,float r,float a,bool warm=false){
 float k=540/z; x=480+x*k;y=232+y*k;r=max(.95f,k*r);
 if(x<-r||y<-r||x>=W+r||y>=H+r)return;
 float inv=1/(r*r);
 for(int j=max(0,int(y-r));j<=min(H-1,int(y+r));j++)
 for(int i=max(0,int(x-r));i<=min(W-1,int(x+r));i++){
 float s=1-((x-i)*(x-i)+(y-j)*(y-j))*inv;if(s<=0)continue;
 float v=s*s*s*a;auto &p=im[j][i];p.r+=v*(warm?1:.21);p.g+=v*(warm?.52:.91);p.b+=v*(warm?.16:1);
 }}
void frame(int mode,int n){
 float t=tau*n/192,angle=.45*sin(t),C=cos(angle),S=sin(angle);
 for(int x=0;x<W;x++){
 float u=(x-490)/540.f;
 float ray=(.5+.24*sin(u*35+t)+.15*sin(61*u-t)+.1*cos(137*u+t*2));
 for(int y=0;y<H;y++){
 float v=y/540.f,f=(mode==2?135:36)*exp(-4*u*u-3.8f*v)*(.4f+ray);
 im[y][x]={2+f*.42f,9+f,18+f*1.14f};
 }}
 for(int i=1;i<2200;i++){
 float z=1+9*rnd(3*i),x=11*(rnd(i)-.5)+.6*sin(t+i),y=6*(rnd(i+567)-.5)+.55*cos(t+i);
 light(x,y,z,.009,30+96*rnd(i+5));if(z<2)light(x,y,z,.04,9);
 }
 if(mode==0){
 for(int i=0;i<130;i++){
 float x=8*(rnd(i+62)-.5),z=5*(rnd(i)+.5),len=.45+1.85*rnd(i+45);
 for(int j=0;j<=140;j++){
 float v=j/140.f,X=x+v*(.38*sin(t*2-v*4+x)+.13*sin(v*9+i)),Y=1.84-v*len,Z=z+.26*v*cos(v*5+i+t);
 float a=powf(.5+.5*cos(t*4-7*v-x*2),6);
 float xx=C*X-S*(Z-5),zz=5+S*X+C*(Z-5);
 light(xx,Y,zz,.018,20+175*a,i%9==0);if(j%6==0)light(xx,Y,zz,.16,2+14*a,i%9==0);
 }}
 }
 if(mode==1){
 for(int i=0;i<4;i++){
 float phi=i*tau/4+t,xx=1.14*cos(phi),zz=4.4+.9*sin(phi),yy=.34*sin(phi);
 bool golden=i==3;
 light(xx,yy,zz,.86,84,golden);light(xx,yy,zz,.11,480,golden);
 for(int j=0;j<3200;j++){
 float a=tau*rnd(j),b=acos(2*rnd(j+1532)-1),r=.43+.045*sin(6*a+3*t)*sin(4*b+t);
 light(xx+r*sin(b)*cos(a+t),yy+r*cos(b),zz+r*sin(b)*sin(a+t),.012,110,golden);
 }}
 for(int j=0;j<10000;j++){
 float a=tau*j/10000.f,r=1.63+.04*sin(a*79+t*6)+.08*cos(4*a+t);
 light(r*cos(a),r*sin(a),4.75+.43*sin(a+t),.009,53+48*sin(45*a+t*7));}
 }
 if(mode==2){
 for(int k=0;k<6;k++){
 float u=t+k*1.0472,x=k?3.4*cos(u):.5*cos(t),z=k?7+1.4*sin(u):4+.5*sin(t),y=k?.64*sin(3*u)-.48:-.26+.26*sin(t*3);
 for(int i=0;i<98;i++)for(int j=0;j<130;j++){
 float a=i*tau/98,v=j/129.f,p=3*t-v*2+k,r=(.62+.09*cos(p))*sin(v*1.75);
 float X=x+r*cos(a),Y=y-.46*cos(v*1.8)+.06*v*sin(12*a+p),Z=z+r*sin(a);
 light(X,Y,Z,.013,8+38*powf(.5+.5*cos(16*a),12)+72*powf(v,24));
 if(j==129)light(X,Y,Z,.15,9);
 }
 for(int i=0;i<28;i++)for(int j=0;j<184;j++){
 float a=tau*i/28,v=j/184.f,r=.48*(1-.64*v);
 light(x+r*cos(a)+v*.24*sin(9*v-3*t+i*.34),y+.1+v*(1.45+.32*sin(i)),z+r*sin(a)+v*.29*cos(v*8-3*t+i),.012,45*(1-v),i%7==0);
 }
 light(x,y,z,.76,42);
 }}
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
 auto p=im[y][x];float shade=1-.39*powf((x-480)/480.f,2)-.14*powf((y-270)/270.f,2);
 auto q=out[n%8][y][x];q[0]=min(255.f,p.r*shade);q[1]=min(255.f,p.g*shade);q[2]=min(255.f,p.b*shade);}
}
int main(int argc,char**argv){
 for(int n=0;n<192;n+=8){
 #pragma omp parallel for num_threads(6)
 for(int i=0;i<8;i++)frame(atoi(argv[1]),n+i);
 fwrite(out,1,sizeof out,stdout);
 }}
