#version 430
#include
uniform sampler3D vapor;
in vec2 uv;
out vec4 frag;

// Integrate a low cloud deck from its silver top down to its dark base.
// The same world directions feed the direct view and the water reflection.
vec3 storm(vec3 v){
    float reach=inversesqrt(.17+sq(max(v.y,0.)));
    vec3 sky=vec3(.69,.91,1.08);
    for(int i=0;i<5;i++){
        float layer=float(i);
        vec3 p=v*((.089-.007*layer)*reach)-vec3(.00153*t,0.,.00047*t);
        float mass=textureLod(vapor,p,0.).x;
        float roll=textureLod(vapor,p*2.83+.024*mass,0.).x;
        float curl=textureLod(vapor,p*8.46-.031*roll,0.).x;
        float lace=textureLod(vapor,p*22.2+.013*curl,0.).x;
        float density=smoothstep(.35,.68,.52*mass+.25*roll+.15*curl+.08*lace);
        float shadow=textureLod(vapor,p+key*.008,0.).x;
        float rim=sat(.89*mass-shadow+.39*(curl-.42));
        vec3 scatter=vec3(.016,.033,.05)+vec3(.48,.62,.75)*rim*(1.-.73*density);
        sky=mix(sky,scatter,1.-exp(-density*(.32+.51*reach)));
    }
    return sky;
}

void main(){
    vec3 v=normalize(look+lens*(up*(uv.y*2.-1.)+rightward*((uv.x*2.-1.)*1.777778)));
    v.y*=mirror;
    vec2 p=v.xy/max(.35,abs(v.z));
    float h=max(.0,p.y);
    vec3 sky=storm(v);
    vec3 col=mix(sky*exp(-h*.91),fog(v),exp(-h*7.9));
    col+=vec3(.61,.146,.034)*exp(-abs(p.y-.047)*9.1)*(.64+.82*sky.r);
    col+=solar*rise()*exp(-3.*abs(p.x))*(.106+.22*sky.g);
    frag=vec4(col,1.);
}
