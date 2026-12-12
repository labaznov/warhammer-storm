#version 430
#include
in vec2 uv;
out vec4 frag;
uniform sampler2D canvas,depthMap;
uniform sampler3D vapor;
uniform float focus,weight;
float diffusion=0.;
float grain(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float depth(vec2 p){return .035005/(1.00016-textureLod(depthMap,p,0.).r);}
//RUINS
//BRAZIERS
// Radiant glass, projected with exactly the same camera as the cage.
vec3 lanternHalo(vec2 pixel){
    vec3 offset=source-eye;
    float z=dot(offset,look);
    if(z<.15)return vec3(0.);
    float scale=.5/(z*lens);
    vec2 center=.5+vec2(.5625*dot(offset,rightward),dot(offset,up))*scale;
    vec2 q=(pixel-center)*vec2(1.777778,1.);
    vec2 r=q/(vec2(.013)+vec2(.080,.127)*scale);
    float inner=exp(-dot(r,r)*.84);
    float falloff=exp(-dot(q,q)/sq(.046+scale*.247));
    if(falloff<.00012)return vec3(0.);
    vec2 arm=scale*vec2(.021,.055);
    float visibility=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        visibility+=smoothstep(-.26,-.091,depth(center+vec2(i,j)*arm)-z);
    }
    vec2 border=smoothstep(vec2(-.055),vec2(.04),.5-abs(center-.5));
    float brightness=(.97+.052*sin(t*24.)+.036*cos(t*31.))*(.88+.74*charge());
    return (vec3(.162,.053,.008)*inner+vec3(.053,.023,.006)*falloff)
        *(visibility/9.)*brightness*border.x*border.y;
}
// Integrate moving density along each ray up to the nearest solid surface.
vec3 volume(vec3 c,vec3 ray,float z,float seed){
    c=ruins(c,ray,z,seed);
    c=braziers(c,ray,z);
    vec3 view=normalize(ray);
    float limit=min(z,46.);
    float step=limit/78.,trans=1.;
    vec3 scatter=vec3(0);
    for(int k=0;k<78;k++){
        float d=step*(float(k)+mix(.5,fract(seed+.61803399*float(k)),.56));
        vec3 p=eye+ray*d;
        float y=max(0.,p.y);
        vec3 a=p-vec3(.36*y+.18*t,1.31*t,0.);
        float b=textureLod(vapor,a*.0066,0.).x;
        float f=textureLod(vapor,a*.0183+.014*b,0.).x;
        float w=textureLod(vapor,a*.047-.011*f,0.).x;
        float detail=textureLod(vapor,a*.092+.013*w,0.).x;
        float n=.403*b+.264*f+.23*w+.103*detail;
        vec2 pit=p.xz-vec2(.26*y,0.);
        float distance=length(vec2(abs(pit.x)-5.49,mod(pit.y+3.4+3.*sign(pit.x),7.1)-3.55));
        distance=min(distance,length(vec2(abs(pit.x)-10.,pit.y-33.))*.57);
        distance=min(distance,length(vec2(abs(pit.x)-8.,pit.y+17.))*.49);
        float heat=1.-smoothstep(.41,2.03+.29*y,distance);
        if(shot==1.||shot==0.){
            float choir=length(vec2(abs(p.x)-5.46,p.z+26.29));
            heat=max(heat,(1.-smoothstep(.42,1.96,choir))*smoothstep(.0,3.8,y));
        }
        float density=heat*smoothstep(.31,.76,n)*exp(-y*.214);
        // Smoke follows a looser curl than the sharply resolved edge below.
        float drift=heat*smoothstep(.39,.76,.68*n+.32*detail)*exp(-y*.353);
        float tongue=drift*exp(-y*.86);
        float ground=exp(-y*1.62)*smoothstep(2.,9.,d);
        float mist=ground*.049*smoothstep(.21,.79,n)+.0028*smoothstep(.35,.8,n);
        float plume=(.303*density+.137*drift)*smoothstep(.41,2.,d);
        vec3 haze=vec3(.081,.138,.152)*(.42+.77*b)+solar*rise()*.17;
        vec3 smoke=mix(vec3(.018,.021,.029),vec3(.119,.132,.148),b*f);
        vec3 light=mix(haze,smoke,plume/(.0001+plume+mist));
        float underlight=.14+.96*smoothstep(.23,.66,n);
        light+=flame*(.179*tongue+.086*heat*exp(-y*.67))*underlight;
        light+=vec3(.075,.104,.147)*density*smoothstep(.35,.91,w);
        vec3 fireball=p-flare();
        float turbulence=.423*b+.45*f+.34*w+.22*detail;
        float shell=length(fireball*vec3(1.,.79,.96))-.712-1.42*(1.-impact());
        float surfaceNoise=shell+.46-1.74*turbulence;
        float flashball=impact()*(1.-smoothstep(-.83,.41,surfaceNoise))*smoothstep(.39,1.14,turbulence);
        float ash=impact()*(1.-smoothstep(.0,.79,surfaceNoise))*(1.-smoothstep(.45,.87,turbulence));
        plume+=ash*3.;
        light=mix(light,vec3(.028,.021,.015),ash);
        plume+=1.36*flashball;
        light+=vec3(17,3.54,.233)*flashball*flashball;
        vec3 direction=p-source;
        light+=solar*(.324+.71*charge())/(.014+dot(direction,direction));
        float shaft=exp(-sq(.51*(p.x+p.y*.671+.2*p.z+1.54)));
        light+=vec3(.159,.196,.231)*shaft;
        float alpha=1.-exp(-step*(mist+plume));
        diffusion+=trans*alpha*(heat*.49+flashball);
        scatter+=trans*alpha*light;
        trans*=1.-alpha;
        if(trans<.01)break;
    }
    c=c*trans+scatter;
    if(shot==4. || shot==2.){
        float depth=(hub.z-eye.z)/ray.z;
        vec2 delta=(eye+depth*ray-hub).xy;
        float r=length(delta);
        float gate=rise();
        float glow=exp(-.346*r);
        float hot=pulse(t-13.5);
        float obstruct=smoothstep(.45,1.04,z/depth);
        vec3 radiance=vec3(1.,.586,.241);
        c+=radiance*gate*glow*(.013+.136*obstruct);
        float extent=1.-smoothstep(.0,1.26,max(0.,-delta.y));
        float beam=exp(-26.*abs(delta.x))*11.+exp(-4.4*abs(delta.x))*.91+exp(-.9*abs(delta.x))*.5;
        float cone=.62+.65*fbm(5.*delta+vec2(.0,-t*.86));
        float front=smoothstep(12.99,13.43,t);
        float signal=front*extent*beam*cone;
        float ring=exp(-abs(r-(t-13.46)*17.)*3.)*exp(-.245*r)*smoothstep(13.45,13.56,t);
        c+=radiance*(gate*(2.24*exp(-.97*r)+11.*exp(-r*r*2.7))+signal+ring*3.)*obstruct;
        c+=radiance*(.249+hot*2.2)*gate*exp(-abs(delta.y)*6.-abs(delta.x)*.24);
        c+=vec3(1.,.702,.371)*hot*.115;
    }
    c+=flame*impact()*pow(sat(dot(normalize(flare()-eye),view)),33.)*.88;
    c+=lanternHalo(uv);
    return c;
}
vec3 glass(vec2 p,float z,float seed){
    float coc=abs(1./max(.44,z)-1./max(.55,focus));
    float blur=min(shot==0.?.012:.006,(shot==0.?.0058:.0034)*coc);
    blur*=shot==2.||shot==4.?.24:1.;
    if(shot==0.)blur*=.73;
    float level=log2(max(1.,blur*textureSize(canvas,0).y*.55));
    vec3 result=textureLod(canvas,uv,level).rgb;
    if(blur<.00075)return result;
    vec2 axis=vec2(cos(seed*6.28),sin(seed*6.28));
    for(int k=1;k<=10;k++){
        axis=mat2(-.737,.675,-.675,-.737)*axis;
        result+=textureLod(canvas,uv+axis*vec2(.55,1.08)*blur*sqrt(float(k)/10.),level).rgb;
    }
    return result/11.;
}
// Pair opposite taps at constant world radii. Cancel the slope on flats,
// reject distant silhouettes and retain the narrow cavity below a rivet.
float contactShade(vec2 p,float z,float seed){
    vec2 axis=vec2(cos(seed*3.14),sin(seed*3.14));
    float result=0.;
    for(int i=1;i<=21;i++){
        axis=mat2(-.737,.675,-.675,-.737)*axis;
        float radius=.0011+.151*sq(float(i)/21.);
        vec2 offset=axis*vec2(.5625,1.)*radius/(lens*z*2.);
        float a=z-depth(p+offset),b=z-depth(p-offset);
        float bound=max(abs(a),abs(b));
        float near=1.-smoothstep(.085+.41*radius,.32+radius,bound);
        float sink=sat((a+b)*.59/radius-.086);
        result+=sink*near;
    }
    return exp(-result*.111);
}
void main(){
    vec2 p=uv-.5;
    float z=depth(uv);
    float seed=grain(gl_FragCoord.xy+fract(t)*271.12);
    vec3 ray=look+lens*2.*(up*p.y+rightward*p.x*1.777778);
    vec3 col=glass(p,z,seed);
    // Keep falling droplets in front of defocused scenery readable.
    vec3 surface=textureLod(canvas,uv,0.).rgb;
    float rain=smoothstep(.03,.24,surface.g-max(surface.r,surface.b));
    col=mix(col,surface,rain*.81);
    if(z<17.){
        float occlusion=contactShade(uv,z,seed);
        vec3 soft=textureLod(canvas,uv,1.52).rgb;
        vec3 relief=clamp(col-soft,-col*.48,col*.43);
        float mask=1.-smoothstep(.18,.48,abs(1./z-1./focus));
        col=(col+relief*(.39*mask))*occlusion;
    }
    vec3 glow=vec3(0);
    for(int k=2;k<8;k++){
        vec3 tap=min(textureLod(canvas,uv,float(k)).rgb,vec3(2.4));
        glow+=max(vec3(0),tap-vec3(.34))*.071+tap*.014;
    }
    col=volume(col+glow,ray,z,seed);
    if(z>6.)col=mix(col,vec3(.106,.151,.208),(.004+.029*fbm(ray.xy*7.+t*.047))*smoothstep(6.,30.,z));
    col*=1.014-1.18*dot(p,p);
    frag=vec4(col*weight,weight*sat(diffusion*12.));
}
