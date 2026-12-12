#version 430
in vec2 uv;
out vec4 frag;
uniform sampler2D plate;
uniform float t,shot;
uniform sampler2D depthMap;
// Restrict optical diffusion to the scattered contribution of bright smoke.
// A foreground silhouette stops the filter at the boundary of the flame.
vec3 atmosphere(vec4 light){
    float size=textureSize(plate,0).y;
    float distance=texture(depthMap,uv).r;
    float skyline=smoothstep(.995,.9997,distance);
    float amount=smoothstep(.0,.35,light.a)*mix(1.,.21,skyline);
    if(amount<.003||distance<.988)return light.rgb;
    vec2 spread=vec2(.5625,1.)*max(.87/size,shot==0.?.00147:.00061);
    vec3 sum=light.rgb*.9;
    float total=.9;
    for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
        if(i==0&&j==0)continue;
        vec2 delta=vec2(i,j);
        vec2 q=clamp(uv+delta*spread,vec2(.001),vec2(.999));
        float w=exp(-dot(delta,delta)*.32);
        w*=1.-smoothstep(.001,.006,abs(texture(depthMap,q).r-distance));
        sum+=texture(plate,q).rgb*w;
        total+=w;
    }
    return mix(light.rgb,sum/total,amount);
}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec3 curve(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
    vec3 x=atmosphere(texture(plate,uv));
    float luma=dot(x,vec3(.21,.72,.07));
    x=mix(vec3(luma),x,.813);
    vec3 c=pow(curve(max(vec3(.0),x*.865-.0036)),vec3(.4545));
    float selective=smoothstep(.096,.79,c.r);
    c=mix(c*vec3(.861,.959,.993)+vec3(.012,.021,.033),c*vec3(1.,.978,.931),selective);
    c*=.93+.092*smoothstep(.12,.79,c.r);
    float g=hash(gl_FragCoord.xy+fract(t)*111.)+hash(gl_FragCoord.yx+t*371.)-1.;
    frag=vec4(c+g*.018,1.);
}
