#version 330
in vec2 uv;
out vec4 dst;
uniform float t,dur;
uniform int k;
uniform sampler2D texA,texB,texC,texD,texE,texF,texG,ink,cue;
#define S smoothstep
#define SAT(x) clamp(x,0.,1.)
const vec2 res=vec2(1920.,816.);
const vec3 sun=vec3(1.,.57,.23);
float sq(float x){return x*x;}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 x){
 vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float pulse(float x,float center,float w){return exp(-sq((x-center)/w));}
vec3 flare(vec2 loc,float f,vec3 tint){
 vec2 r=(uv-loc)*res;
 float d=length(r);
 vec2 r2=abs(rot(.78)*r);
 float beams=exp(-abs(r.y)*.5-abs(r.x)*.006)+.38*exp(-abs(r.y)*.12-abs(r.x)*.005)
 +.56*(exp(-r2.x*.47-r2.y*.052)+exp(-r2.y*.47-r2.x*.052));
 return f*(tint*(.51*beams+.46*exp(-d*.015))+(vec3(1.,.88,.58)*1.7)*exp(-d*.084));
}
vec3 branch(vec3 col,vec2 xy,float lod,float darkness){
 if(min(xy.x,xy.y)<0.||max(xy.x,xy.y)>1.)return col;
 vec4 s=textureLod(texG,xy,lod);
 return mix(col,s.rgb*darkness,s.a*.95);
}
vec3 lake(vec2 p,float y,vec2 center,float delay,out vec2 d){
 float z=p.y-y; d=vec2(0.);
 float m=S(0.,.045,z);
 float turb=noise(vec2(p.x*14.+t*.5,p.y*270.+t*1.8))-.5;
 float small=noise(vec2(p.x*44.-t,p.y*530.-t*3.4))-.5;
 float r=length((p-center)*vec2(1.,3.45));
 float wave=0.;
 for(int j=0;j<2;j++){
 float age=(t-delay-float(j)*2.3);
 float diff=r-.119*age;
 wave+=sin(diff*450.)*exp(-sq(diff/.034))*S(.0,.22,age)*(1.-S(1.,2.15,age));
 }
 d=m*vec2(.024*turb+.012*small,.013*turb+.005*small+wave*.006);
 float fleck=pow(max(0.,turb*1.65+small*.77),4.);
 return vec3(.96,.89,.71)*(m*fleck*.34+wave*.20);
}
vec3 cel(float id,vec2 at){
 id=clamp(id,0.,5.);
 vec2 rc=vec2(mod(id,2.),floor(id*.5));
 return textureLod(texD,(rc+.017+clamp(at,0.,1.)*.966)/vec2(2.,3.),0.).rgb;
}
vec3 memory(vec3 col,float a){
 vec2 p=(uv-vec2(.707-.038*a,.5))*res;
 p=rot(-.072+.136*a)*p;
 p.y-=min(t,0.)*1430.;
 float size=1080.+a*80.;
 float travel=1.-S(-.14,.78,t);
 float f=p.x/size+.50-travel*1.10;
 vec2 at=vec2(fract(f),p.y/530.+.5);
 float dy=abs(p.y);
 float holes=length(max(vec2(abs(fract(f*23.)-.5)*size/23.,abs(dy-297.))-vec2(10.,12.),0.));
 if(dy<328.&&holes>2.){
   vec3 paper=vec3(.071,.038,.027)+.06*hash(floor(p*.53));
   if(abs(dy-321.)<1.||abs(dy-269.)<1.||abs(abs(at.x-.5)-.492)*size<1.)paper+=sun*.54;
   if(fract(f*12.)<.025&&dy>312.)paper+=sun*.61;
   if(dy<264.&&abs(at.x-.5)<.484){
     float id=t<1.27?0.:t<1.39?1.:t<1.66?2.:t<1.81?3.:t<2.82?4.:5.;
     if(floor(f)!=0.)id=floor(f)<0.?0.:5.;
     at=(at-.5)*vec2(.985,.995)*(1.-.12*a)+.5+vec2(.045*a,0.);
     paper=cel(id,at);
     if(floor(f)!=0.)paper*=vec3(.71,.56,.43);
     paper*=1.-.25*pow(length(at-.5)*1.4,2.);
   }
   col=mix(col,paper,S(-.5,.09,t)*S(.25,.44,uv.x));
 }
 return col;
}
// Wings rotate about their roots and change projected area on each beat.
vec3 butterfly(vec2 at,float phase,float size){
 vec2 r=rot(.47*sin(phase*.37)-.37)*(uv-at)*res/size;
 float flap=.16+.84*abs(cos(phase));
 r.x=abs(r.x)/flap;
 vec2 u=rot(.63)*(r-vec2(.56,-.42));
 vec2 v=rot(-.62)*(r-vec2(.37,.29));
 float edge=min(length(u/vec2(.73,.292)),length(v/vec2(.47,.27)));
 float vein=pow(abs(cos(atan(r.y,r.x)*14.+length(r)*3.)),16.);
 float main=(1.-S(.89,1.,edge))*(.45+.43*vein)+.55*pulse(edge,.90,.081);
 return vec3(1.,.75,.31)*(main+.43*exp(-dot(r,r)*.95));
}
vec3 thread(vec3 c){
 if(k==5)return c;
 float x=uv.x;
 float a=k==1?.806:.845;
 float y=a+.05*sin(8.*x-t*1.12)+.026*cos(12.*x+t*.88)+.022*sin(4.*x+t);
 if(k==0)y+=.14*(1.-S(.10,.34,x));
 if(k==1)y+=.042*(1.-S(.26,.45,x));
 if(k==2)y+=.07*cos(x*5.-t);
 if(k==3)y+=.24*S(.38,.69,x);
 float grow=S(-.25,3.8,t)*1.37-.02;
 float h=(uv.y-y)*816.;
 float band=(1.-S(.38,1.55,abs(h)))*(1.-S(grow-.01,grow,x));
 vec3 red=k==1?vec3(.93,.69,.36):vec3(.73,.047,.05);
 float fleck=pulse(x,fract(t*.26+.91),.038);
 c=mix(c,red+.4*fleck,(k==1?.58:.83)*band);
 c+=sun*band*fleck*.8;
 return c;
}
void main(){
 float a=SAT(t/dur);
 vec2 s=uv,delta;
 vec3 c,light=vec3(0.);
 if(k==0){
   float z=1.015+a*.128;
   vec2 o=vec2(.41-.09*a,.44);
   s=(uv-o)/z+o;
   c=texture(texA,s*vec2(1.,.494)+vec2(0.,.003)).rgb;
   light=flare((vec2(.421,.293)-o)*z+o,.24+.84*pulse(t,1.63,.39),sun);
   light+=flare((vec2(.144,.184)-o)*z+o,.76*pulse(t,3.03,.28),sun);
   c=branch(c,vec2((1.-uv.x+.165-.092*a)/.41,(uv.y-.635-.11*a)/.65),4.55,.48);
   c=branch(c,vec2((uv.x+.16+.063*a)/.39,(uv.y-.67+.06*a)/.61),4.,.49);
 }else if(k==1){
   float z=1.12-.097*a;
   vec2 o=vec2(.56,.42);
   s=(uv-o)/z+o;
   vec3 rip=lake(s,.846,vec2(.43,.896),1.02,delta);
   c=texture(texA,(s+delta)*vec2(1.,.492)+vec2(0.,.505)).rgb+rip;
   light=flare((vec2(.412,.353)-o)*z+o,.18+.38*pulse(t,.84,.33)+.36*pulse(t,3.72,.61),vec3(.63,.84,1.));
   light+=flare((vec2(.59,.485)-o)*z+o,.51*pulse(t,2.76,.28),vec3(.74,.82,1.));
   c=branch(c,vec2((uv.x+.18-.07*a)/.36,(.34-uv.y)/.50),4.2,.14);
 }else if(k==2){
   float z=1.01+.119*a+.055*exp(-max(0.,t)*5.);
   vec2 o=vec2(.30,.35);
   s=(uv-o)/z+o;
   c=texture(texF,s).rgb;
   vec2 finger=(vec2(.398,.272)-o)*z+o;
   float rise=S(.51,3.33,t);
   vec2 fly=finger+vec2(.148*rise+.012*sin(t*5.7),-.038-.136*rise+.021*sin(t*6.));
   float energy=.4+.97*pulse(t,1.02,.21)+.42*pulse(t,2.46,.36);
   light=flare(finger,energy,sun)+flare(fly,.41,sun);
   light+=butterfly(fly,12.*t,32.+11.*rise)*S(.27,.88,t);
   c=branch(c,vec2((1.-uv.x+.22-.085*a)/.37,(uv.y-.53)/.68),4.2,.33);
 }else if(k==3){
   float z=1.13-.111*a;
   vec2 o=vec2(.66,.38);
   s=(uv-o)/z+o;
   vec2 orig=vec2(.222,.505)+s*vec2(.494,.491);
   c=texture(texB,orig).rgb;
   vec2 tear=(vec2(.870,.496)-o)*z+o;
   light=flare(tear,.18+.96*pulse(t,1.854,.24),sun);
   c=branch(c,vec2((uv.x+.084+.072*a)/.32,(.255-uv.y)/.49),2.7,.78);
 }else if(k==4){
   s=vec2(.12+.036*a+uv.x*.66,.008+.48*uv.y);
   c=texture(texC,s).rgb*vec3(.62,.54,.5);
   c*=.45+.55*S(.24,.84,uv.x);
   c=memory(c,a);
   light=flare(vec2(.72+.124*a,.354+.028*cos(t)),.95*pulse(t,.72,.23)+.56*pulse(t,2.89,.35)+1.16*S(4.,5.,t),sun);
   c=branch(c,vec2((uv.x+.118-.05*a)/.40,(uv.y-.74+.04*a)/.67),4.35,.48);
 }else{
   float z=1.182-.174*(1.-sq(1.-a));
   vec2 o=vec2(.38,.55);
   s=(uv-o)/z+o;
   vec3 rip=lake(s,.748,vec2(.313,.758),2.45,delta);
   c=texture(texE,s+delta*(1.-S(.56,.77,s.x))).rgb+rip;
   // Distant birds with independently phased upstroke, downstroke and glide.
   if(uv.y<.44 && uv.x<.64)for(int i=0;i<7;i++){
     float m=float(i);
     float phase=t*6.3+m*2.1;
     vec2 at=vec2(.533-.063*t-m*.026,.315-.033*t-.046*sin(.93*m)-.004*sin(phase)-.013*m);
     vec2 xy=(s-at)*res/(9.+5.*sin(m*2.72+1.));
     xy=rot(.26+.27*sin(m+t))*xy;
     float wing=abs(xy.x);
     float flap=.53*sin(phase)+.25;
     float cy=-wing*flap+.095*sin(wing*6.283);
     float opacity=(1.-S(.024,.18,abs(xy.y-cy)))*(1.-S(.56,1.,wing));
     c=mix(c,vec3(.17,.135,.13),.83*opacity);
   }
   light=flare((vec2(.335,.746)-o)*z+o,.26+.5*pulse(t,2.24,.47),sun);
 }
 c=thread(c+light);
 vec2 z=uv+vec2(.005*(.5-a),.011*(.5-a));
 float delay=texture(cue,z).r*255./48.;
 float arrive=S(delay,delay+.245,t);
 vec4 txt=texture(ink,z);
 float opacity=1.-S(dur-(k==4?1.13:.55),dur-(k==4?.39:.06),t);
 float shade=textureLod(ink,z-vec2(.0012,.003),2.15).a;
 c*=1.-shade*opacity*arrive*.32;
 c=mix(c,txt.rgb,txt.a*arrive*opacity);
 dst=vec4(c,1.);
}
