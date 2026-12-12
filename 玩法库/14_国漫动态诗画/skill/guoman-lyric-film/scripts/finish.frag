#version 330
in vec2 uv;
out vec4 dst;
uniform sampler2D first,second;
uniform float n,u;
uniform int cut;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 x){
 vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float glow(float x,float r){return exp(-x*x/r/r);}
void main(){
 vec3 c=texture(first,uv).rgb;
 vec3 milk=vec3(1.,.952,.846);
 if(cut>0){
 vec3 b=texture(second,uv).rgb;
 if(cut==1){
 float h=uv.x+.22*pow(abs(uv.y-.6),2.)-1.58*u+.25;
 c=mix(b,c,smoothstep(-.095,.095,h))+vec3(1.,.74,.38)*(.34*glow(h,.092)+.26*glow(h,.017));
 }
 if(cut==2){
 vec2 xy=(uv-.5)*vec2(13,6);
 float f=noise(xy)*.53+noise(xy*2.2)*.25+.14*noise(xy*5.)+.08*noise(xy*11.);
 float h=1.-uv.x+.51*(f-.5)-1.7*u+.35;
 c=mix(b,c,smoothstep(-.08,.08,h))+vec3(1.,.23,.036)*(.76*glow(h,.08)+.39*glow(h,.025)+.24*glow(h,.22));
 }
 if(cut==3){
 c=mix(mix(c,b,smoothstep(.33,.60,u)),milk,.93*glow(u-.47,.211));
 }
 if(cut==4){
 float h=1.-uv.y+.164*(uv.x-.5)-1.44*u+.22;
 c=mix(b,c,smoothstep(-.043,.04,h))*(1.-.86*glow(h,.046));
 }
 if(cut==5){
 float f=length((uv-vec2(.72,.43))*vec2(1.82,1.));
 float h=u-f*.202;
 c=mix(c,b,smoothstep(.19,.65,h));
 c=mix(c,milk,.77*glow(h-.419,.205));
 }
 }
 vec2 q=uv-.5;
 c*=(1.-.30*dot(q,q)-.09*smoothstep(.43,.72,length(q)));
 c=mix(c,milk,.93*(1.-smoothstep(-1.,12.,n)));
 c=mix(c,milk,smoothstep(477.,498.,n));
 float grain=hash(gl_FragCoord.xy+n*1.676)-.5;
 c+=.032*grain;
 vec2 d=abs(q)*vec2(1920.,816.)-vec2(939.,387.);
 c*=1.-smoothstep(18.,19.5,length(max(d,vec2(0.))));
 dst=vec4(c,1.);
}
