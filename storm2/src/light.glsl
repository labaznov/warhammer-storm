uniform float t,lens,mirror,flash,shot;
uniform vec3 eye,rightward,up,look,hip,source;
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
float sq(float a){return a*a;}
float rise(){return smoothstep(12.28,13.54,t);}
float charge(){return smoothstep(10.03,12.19,t)*(1.-smoothstep(13.45,14.81,t));}
vec3 solar=vec3(1.,.51,.158);
vec3 flame=vec3(1.,.237,.035);
vec3 hub=vec3(0,15,53);
vec3 fog(vec3 v){
    float horizon=1.-smoothstep(0.,.35,abs(v.y));
    return mix(vec3(.108,.177,.221),vec3(.246,.309,.342),horizon)+vec3(.006,.011,.013)*rise();
}
vec3 air(vec3 p,vec3 color,vec3 v,float d){
    float y=max(0.,p.y);
    float gust=fbm(p.xz*.08-vec2(t*.06,0.));
    float low=exp(-y*.32);
    float density=(.0023+(.002+.005*gust)*low)*max(0.,d-4.);
    density+=.0043*max(0.,d-32.);
    float lift=exp(-sq((p.y-7.)*.076));
    vec3 fill=fog(v)*(.63+.25*gust+.31*low);
    return mix(fill,color,exp(-density));
}
vec3 key=normalize(vec3(-.7,1.,.125));
vec3 shadowPoint(vec3 p){
    vec3 u=normalize(cross(key,vec3(0,1,0)));
    vec3 q=p-hip;
    float width=shot==0.?1.1:4.7;
    return vec3(dot(q,u)/width,dot(q,cross(u,key))/width,-dot(q,key)/6.);
}
float pulse(float age){
    return smoothstep(-.07,0.,age)*exp(-max(0.,age)*3.2);
}
vec3 flare(){
    if(t<5.68)return vec3(-3.36,.51,-11.3);
    if(t<7.75)return vec3(3.34,.64,-7.35);
    return vec3(3.34,.62,1.3);
}
float impact(){return pulse(t-4.65)+pulse(t-5.94)+pulse(t-8.38);}
// The same row spacing and wind direction as the pyres in the camera pass.
vec3 fireline(vec3 p,vec3 n,vec3 view){
    vec3 shine=vec3(0.);
    for(int i=0;i<2;++i){
        float side=i==0?-1.:1.;
        float home=.15-3.*side;
        float row=home+7.1*floor((p.z-home)/7.1+.5);
        float seed=fract(.37*row+.173*side);
        float pulse=.56+.72*noise(vec2(seed*24.,t*3.7))+.13*sin(11.*t+row);
        vec3 delta=vec3(side*5.49+.15,.48+.58*pulse,row)-p;
        float d2=dot(delta,delta);
        vec3 l=normalize(delta);
        float direct=sat(dot(n,l));
        float shineAngle=sat(dot(reflect(view,n),l));
        float rough=pow(shineAngle,16.)*.41+pow(shineAngle,121.)*2.7;
        vec3 tint=mix(vec3(1.,.191,.027),vec3(1.,.49,.19),pulse*.6);
        shine+=tint*(.48+seed)*pulse*(.091*direct+rough)*4.7/(3.+d2);
    }
    return shine;
}

vec3 fire(vec3 p,vec3 n){
    vec3 l=source-p;
    vec3 b=flare()-p;
    return vec3(1.,.333,.063)*(.098+.22*charge())*(.09+sat(dot(n,normalize(l))))/(.012+dot(l,l))+
        flame*impact()*33.*(.16+sat(dot(n,normalize(b))))/(.28+dot(b,b));
}
