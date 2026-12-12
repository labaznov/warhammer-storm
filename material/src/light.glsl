uniform float t,lens,mirror,flash,storm,region;
uniform vec3 eye,rightward,up,look,footA,footB,hip,source;
uniform sampler2D noiseMap;
float sat(float v){return clamp(v,0.,1.);}
float hash(vec2 p){return textureLod(noiseMap,(p+.5)/512.,0.).x;}
float noise(vec2 p){vec2 b=floor(p),a=fract(p);return hash(b+a*a*(3.-2.*a));}
mat2 spin=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){
    float a=0.,r=.51;
    for(int i=0;i<6;i++){a+=noise(p)*r;p=spin*p*2.08+41.32;r*=.496;}
    return a;
}
float front(){return smoothstep(2.42,6.21,t);}
vec3 fog(vec3 v){
    float back=pow(sat(dot(v,normalize(vec3(.36,.09,-1.)))),5.);
    return mix(mix(vec3(.033,.073,.088),vec3(.259,.292,.164),back),mix(vec3(.008,.025,.033),vec3(.055,.108,.13),back),front())+storm*vec3(.114,.23,.27);
}
vec3 air(vec3 p,vec3 color,vec3 v,float d){
    float dust=exp(-max(0.,p.y)*.132);
    float k=max(0.,d-3.7);
    float mist=(.0067+(.024+.021*noise(p.xz*.19+t*.12))*dust)*k;
    float smoke=exp(-max(0.,p.y)*1.36)*smoothstep(3.,16.,d)*fbm(p.xz*.63-t*.31);
    return mix(fog(v)*(.28+.55*dust),color,exp(-mist-smoke*.44));
}
vec3 key=normalize(vec3(-.96,.79,.388));
vec3 shadowPoint(vec3 p){
    vec3 u=normalize(cross(key,vec3(0,1,0)));
    vec3 q=p-hip;
    return vec3(dot(q,u)/2.3,dot(q,cross(u,key))/2.3,-dot(q,key)/3.2);
}
vec3 fire(vec3 p,vec3 n){
    vec3 l=source-p;
    return vec3(1.,.318,.043)*flash*max(.016,dot(n,normalize(l)))*3.81/(.17+dot(l,l));
}
