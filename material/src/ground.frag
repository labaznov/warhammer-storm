#version 430
#include
uniform sampler2D reflected;
in vec2 uv;
out vec4 frag;
float ripples(vec2 a){
    vec2 cell=floor(a);
    float h=hash(cell);
    vec2 off=vec2(h,hash(cell.yx+39.))*.63+.18;
    float d=length(fract(a)-off);
    float age=fract(h*26.+t*1.66);
    return cos(d*75.-age*34.)*smoothstep(.138,.0,abs(d-age*.44))*(1.-age)*smoothstep(.49,.26,d);
}
void main(){
    vec3 ray=look+lens*(up*(uv.y*2.-1.)+rightward*((uv.x*2.-1.)*1.777778));
    if(ray.y>-.005)discard;
    float z=-eye.y/ray.y;
    vec3 v=normalize(ray),p=eye+ray*z;
    gl_FragDepth=1.00016-.035005/z;
    vec2 u=p.xz;
    float s=fbm(u*1.84),b=noise(u*12.),a=hash(u*95.);
    float wet=smoothstep(.29,.55,s+.067*b);
    float r=ripples(u*2.65);
    vec2 slope=vec2(noise(u*5.)-.5,noise(u*8.9)-.5)*.021+(vec2(b,a)-.5)*(.007+.061*(1.-wet))+r*.021;
    float d=length(ray)*z;
    vec2 m=uv+slope*vec2(.34,1.)*min(1.,8./d);
    vec3 ref=textureLod(reflected,m,1.18+3.1*(1.-wet)+a*.57).rgb;
    float fres=pow(1.+v.y,5.);
    float grit=fbm(37.*u);
    vec3 color=vec3(.027,.032,.033)*(.22+.89*a+.82*b)*(.21+grit*1.4);
    color+=ref*(.25+.75*wet)*(.048+.916*fres)*(.57+.69*grit);
    float pool=smoothstep(.568,.626,s+.072*b)*smoothstep(.54,1.67,abs(p.x));
    color+=vec3(.091,.165,.012)*pool*(.05+1.09*grit+.31*r);
    color+=vec3(.38,.701,.032)*smoothstep(.54,.91,r)*.31;
    color+=fire(p,vec3(0,1,0))*.146;
    float blaze=pow(max(0.,1.-abs(v.x+.18+.4*slope.y)*2.65),7.);
    color+=vec3(.273,.061,.009)*wet*blaze*pow(grit*1.5,2.)*smoothstep(6.,18.,d);
    float occlusion=1.-.56*exp(-dot((p-hip).xz,(p-hip).xz)*1.33);
    for(int i=0;i<2;i++){
        vec3 foot=i==0?footA:footB;
        vec2 delta=(p.xz-foot.xz-vec2(0,.084))*vec2(2.84,1.91);
        occlusion*=1.-.93*exp(-dot(delta,delta)*1.14)*exp(-max(0.,foot.y-.245)*6.);
    }
    color=mix(color,color*vec3(.21,.30,.34)+fire(p,vec3(0,1,0))*.17,front()*(1.-storm*.48));
    color+=vec3(.014,.025,.032)*front()*(.65+.65*grit);
    frag=vec4(air(p,color*occlusion,v,d),1.);
}
