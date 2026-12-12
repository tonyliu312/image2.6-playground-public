#version 330
uniform float t;
uniform int k;
out vec2 v;
flat out vec4 pigment;
flat out vec2 kind;
float rnd(float x){return fract(sin(x*12.9898)*43758.54);}
void main(){
 int i=gl_InstanceID;
 float f=float(i+1200*k);
 float a=rnd(f+1.),b=rnd(f*2.5),z=rnd(f*3.25),seed=rnd(f*7.736),p=seed*6.283;
 vec2 xy=vec2(a,b);
 float tilt=t,rad=1.,alpha=.46,aspect=1.,blur=.23;
 vec3 color=vec3(1.,.91,.67);
 bool petal=i<43&&(k==0||k==3||k==4||k==5);
 bool hot=k==2||k==4;
 if(petal){
   if(k==5&&i>7){gl_Position=vec4(3,3,0,1);return;}
   float depth=.35+z*z*1.42;
   rad=(5.+10.*seed)*depth;
   tilt=p+sin(t*2.59+p)+t*(1.+seed*2.);
   aspect=.14+.54*abs(cos(t*3.+p));
   xy.x+=.077*depth*t+.052*sin(t*1.9+p);
   xy.y+=depth*(.137+.065*seed)*t+.036*sin(t*2.8+f);
   color=k==4?vec3(1.,.72,.34):vec3(.76,.046,.042);
   blur=.08+.74*smoothstep(.69,1.,z);
   alpha=.77-.36*smoothstep(.67,1.,z);
 }else{
   if(i>350&&k!=2&&k!=5){gl_Position=vec4(3,3,0,1);return;}
   float power=z*z;
   xy.x+=.016*t+.025*cos(p+t*.96);
   xy.y+=(.019+power*.096)*t*(k==5?1.23:hot?-1.76:-.32);
   rad=.85+power*(hot?3.85:k==5?3.6:2.27);
   if(z>.972)rad*=3.6;
   alpha=(.30+.57*(.5+.5*cos(4.*t+p)))*(z>.972?.30:.95);
   color=k==1||k==5?vec3(.96,.985,1.):hot?vec3(1.,.52+.39*a,.157):color;
   aspect=hot?.42:1.;
   tilt=hot?-1.19+.25*cos(t+p):0.;
   blur=.16+power*.68;
 }
 xy=fract(xy)*1.10-.05;
 float textX=k==0||k==2||k==5?.718:.232;
 if(abs(xy.x-textX)<.17&&abs(xy.y-.48)<.25)alpha*=.35;
 v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 vec2 d=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*vec2(v.x,v.y*aspect)*rad;
 gl_Position=vec4((xy+d/vec2(1920.,816.))*2.-1.,0.,1.);
 pigment=vec4(color,alpha);
 kind=vec2(petal?1.:0.,blur);
}
