#version 330
in vec2 v;
flat in vec4 pigment;
flat in vec2 kind;
out vec4 color;
void main(){
 vec2 p=v;
 if(kind.x>.5){
 p.y+=.25*(1.-p.x*p.x);
 p.y*=1.1+.47*p.x;
 }
 float a=1.-smoothstep(1.-kind.y-.19,1.,length(p));
 color=vec4(pigment.rgb*(1.+.22*p.y)+kind.x*.076*(1.-p.x),pigment.a*a);
}
