#version 430
#include
in vec2 uv;
out vec4 frag;
uniform sampler2D canvas,depthMap;
uniform sampler3D vapor;
uniform float focus,weight;
float grain(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float depth(vec2 p){return .035005/(1.00016-textureLod(depthMap,p,0.).r);}
// Integrate moving density along each ray up to the nearest solid surface.
vec3 volume(vec3 c,vec3 ray,float z,float seed){
    vec3 n=normalize(ray);
    float limit=min(z,29.);
    float step=limit/18.,transmittance=1.;
    vec3 scatter=vec3(0);
    float angle=pow(sat(dot(normalize(vec3(.26,.186,-1)),n)),6.);
    vec3 sun=mix(vec3(.051,.082,.101),vec3(.39,.391,.215),angle);
    float night=front();
    sun=mix(sun,vec3(.008,.026,.032),night);
    for(int k=0;k<18;k++){
        float d=step*(float(k)+seed);
        vec3 p=eye+ray*d;
        vec3 a=p*vec3(.028,.057,.032)-vec3(.021*t,.006*t,.0004*t);
        float b=textureLod(vapor,a*.71,0.).x;
        float mist=textureLod(vapor,a*2.7+.033*b,0.).x;
        float whorl=.56*b+.29*mist+.15*textureLod(vapor,a*6.6,0.).x;
        float density=smoothstep(.22,.9,whorl);
        float height=max(.0,p.y);
        float air=.036*exp(-height*.36)*smoothstep(2.5,8.,d)+.057*exp(-height*1.76);
        float plume=smoothstep(.5,.83,whorl)*smoothstep(2.,6.,abs(p.x))*smoothstep(5.,11.,d);
        float across=smoothstep(hip.z+1.6,hip.z-2.44,p.z);
        float curtain=exp(-pow((p.z-hip.z+5.4)*.154,2.));
        float steam=smoothstep(.16,.76,whorl)*night;
        float tau=step*(air*density+plume*.037+steam*(.026+.26*curtain*across));
        if(z<7.5)tau*=mix(1.,.4,smoothstep(.24,1.5,p.y)*night*(1.-smoothstep(5.5,7.5,z)));
        float industrial=night*smoothstep(2.6,6.6,abs(p.x))*smoothstep(.3,2.4,p.y);
        float attenuation=exp(-tau*(1.-.39*industrial));
        vec3 light=sun+vec3(.18,.28,.36)*storm;
        // Cold lateral shafts crossing through the mist behind the walker.
        float shaft=p.x-.86*p.y+.167*p.z+1.44;
        float beam=exp(-.51*shaft*shaft)+.51*exp(-2.2*(shaft-2.46)*(shaft-2.46));
        float drift=pow(max(0.,mist),3.);
        light+=night*vec3(.083,.213,.197)*curtain*(.49+.71*beam)*(.61+drift)*across;
        light+=night*vec3(.014,.075,.09)*pow(sat(dot(n,normalize(vec3(-.31,.24,-1.)))),15.)*curtain;
        vec3 delta=p-source;
        float smoke=exp(-dot(delta,delta)*.87)*smoothstep(.17,.72,whorl);
        light+=flash*vec3(1.,.401,.092)*(2.62+1.05*steam+4.32*smoke)/(.19+dot(delta,delta));
        scatter+=transmittance*(1.-attenuation)*light;
        transmittance*=attenuation;
    }
    c=c*transmittance+scatter;
    // Black convection plumes lit from below, shaped in wind-sheared world space.
    if(z>6.){
        vec3 smoke=vec3(0);
        float visibility=1.;
        for(int i=0;i<32;i++){
            float u=(float(i)+seed)/32.;
            float d=6.+u*min(67.,z-6.);
            vec3 p=eye+ray*d;
            float y=max(.0,p.y);
            vec3 a=p-vec3(.364*y+.12*t,.795*t,0.);
            float b=textureLod(vapor,a*.00416+vec3(0.,.0047*t,0.),0.).x;
            float f=textureLod(vapor,a*.0097+.009*b,0.).x;
            float small=textureLod(vapor,a*.026-.008*f,0.).x;
            float heat=0.;
            for(int j=0;j<5;j++){
                float s=float(j);
                vec2 pit=vec2(8.7+6.*sin(s*6.81+1.)+6.01*s,-24.+16.*sin(s*2.13)+11.*s);
                pit.x*=j%2==0?1.:-1.;
                if(j==0)pit=vec2(-7.3,-29.);
                if(j==1)pit=vec2(9.4,-12.);
                if(j==2)pit=vec2(8.8,11.8);
                if(j==3)pit=vec2(-8.1,25.);
                if(j==4)pit=vec2(6.7,34.);
                float r=length(p.xz-pit-vec2(.307*y,0));
                heat=max(heat,1.-smoothstep(1.,4.7+y*.34,r));
            }
            float plume=heat*(.48*b+.29*f+.23*small);
            float mask=smoothstep(.073,.486,plume)*exp(-y*.063);
            float light=smoothstep(.25,.68,plume+.158*small-.053*y);
            light*=1.-.61*smoothstep(12.,21.,eye.z)*(1.-smoothstep(-2.,2.,p.z));
            float segment=min(67.,z-6.)/32.;
            vec3 firelight=vec3(2.4,.334,.021)*(1.-.6*smoothstep(4.3,6.6,t))*pow(light,1.88);
            firelight+=vec3(.669,.082,.009)*(1.-.46*smoothstep(4.3,6.6,t))*mask*exp(-.311*y);
            vec3 vaporColor=mix(vec3(.007,.009,.014),vec3(.145,.122,.098),.64*b+.32*f);
            float opacity=1.-exp(-segment*mask*.53);
            smoke+=visibility*opacity*(vaporColor+firelight);
            visibility*=1.-opacity;
        }
        c=mix(c*visibility+smoke,c*mix(.68,1.,visibility)+smoke*vec3(.43,.51,.59),night);
    }
    return c;
}
vec3 glass(vec2 p,float z,float seed){
    float coc=abs(1./max(.44,z)-1./max(.55,focus));
    float b=(1.-smoothstep(1.67,2.77,t))*smoothstep(6.,22.,z)*.00074;
    float blur=b+smoothstep(2.62,3.41,t)*min(.010,.014*coc);
    blur*=1.-.48*smoothstep(4.35,5.21,t)*(1.-smoothstep(5.4,7.,z));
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
void main(){
    vec2 p=uv-.5;
    float z=depth(uv),occ=0.;
    float seed=grain(gl_FragCoord.xy+fract(t)*271.12);
    vec3 ray=look+lens*2.*(up*p.y+rightward*p.x*1.777778);
    vec3 col=glass(p,z,seed);
    // Keep falling droplets in front of defocused scenery readable.
    vec3 surface=textureLod(canvas,uv,0.).rgb;
    float rain=smoothstep(.03,.24,surface.g-max(surface.r,surface.b));
    col=mix(col,surface,rain*.81);
    if(z<17.){
        vec2 axis=vec2(cos(seed*3.14),sin(seed*3.14));
        for(int i=1;i<=19;i++){
            axis=mat2(-.737,.675,-.675,-.737)*axis;
            float radius=.0074*i;
            vec2 offset=axis*vec2(.5625,1.)*radius/(lens*z*2.);
            float a=z-depth(uv+offset),b=z-depth(uv-offset);
            occ+=clamp((a+b)*.46/radius-.11,0.,1.)*(1.-smoothstep(.19,.49,max(abs(a),abs(b))));
        }
        col*=exp(-occ*.157);
    }
    vec3 glow=vec3(0);
    for(int k=2;k<8;k++){
        vec3 tap=textureLod(canvas,uv,float(k)).rgb;
        glow+=max(vec3(0),tap-vec3(.31))*.097+tap*.014;
    }
    for(int k=-6;k<=6;k++){
        vec3 flare=textureLod(canvas,uv+vec2(.01*k,0.),3.).rgb;
        glow+=max(flare-.86,vec3(0.))*.019;
    }
    col=volume(col+glow,ray,z,seed);
    col*=1.066-(1.36+.44*front())*dot(p,p);
    frag=vec4(col*weight,weight);
}
