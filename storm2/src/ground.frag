#version 430
#include
uniform sampler2D reflected;
uniform sampler2DShadow shade;
in vec2 uv;
out vec4 frag;
vec2 ripples(vec2 a){
    vec2 cell=floor(a);
    float h=hash(cell);
    vec2 off=vec2(h,hash(cell.yx+39.))*.34+.33;
    vec2 delta=fract(a)-off;
    float d=length(delta);
    vec2 radial=delta/max(.001,d);
    float age=fract(h*26.+t*1.73);
    float crest=d-.35*age;
    float decay=smoothstep(.0,.076,age)*(1.-age)*(1.-smoothstep(.27,.33,d));
    return radial*sin(crest*93.)*exp(-136.*crest*crest)*decay;
}
void main(){
    vec3 ray=look+lens*(up*(uv.y*2.-1.)+rightward*((uv.x*2.-1.)*1.777778));
    if(ray.y>-.005)discard;
    float z=-eye.y/ray.y;
    vec3 v=normalize(ray),p=eye+ray*z;
    gl_FragDepth=1.00016-.035005/z;
    vec2 u=p.xz;
    float d=length(ray)*z;
    float footprint=length(fwidth(u));
    float detail=1.-smoothstep(.009,.089,footprint);
    float fine=1.-smoothstep(.003,.011,footprint);
    float grit=mix(.5,noise(u*45.),1.-smoothstep(.008,.027,footprint));
    float grain=mix(.5,hash(u*151.),fine);
    float bed=fbm(spin*u*6.);

    // Stagger the courses. Give each flagstone its own fall and split plane.
    vec2 scale=vec2(1.54,.86);
    vec2 tile=(u+.039*(bed-.5)+.011*(grit-.5))/scale;
    tile.x+=floor(tile.y)*.514+.12*hash(vec2(floor(tile.y),9.));
    float seed=hash(floor(tile));
    vec2 local=(fract(tile)-.5)*scale;
    vec2 edges=.5*scale-abs(local);
    float joint=min(edges.x,edges.y);
    float split=local.x*(.52+seed)+local.y*(seed*3.-1.5)
               +1.4*(seed-.5)+.181*(bed-.5)+.037*(grit-.5);
    float fracture=abs(split)*1.62+.004;
    float gap=min(joint,fracture);
    float width=clamp(.65*fwidth(gap),.0025,.043);
    float stone=smoothstep(.011-width,.011+width,gap);
    float bevel=stone*(1.-smoothstep(.012,.036+width,gap))*(.31+.69*detail);
    float trench=(1.-stone)*min(1.,.017/width);
    float puddle=fbm(u*vec2(1.16,.85)+.19*bed)+.19*(seed-.5)+.08*(grit-.5);
    float wet=smoothstep(.343,.541,puddle-.21*bevel);

    // The thin film on exposed stone diffuses the mirror. Deeper pools hold the skyline.
    vec2 flow=vec2(noise(u*vec2(3.6,13.)+t*.41),noise(u*vec2(8.,39.)-t*.77))-.5;
    flow*=1.-smoothstep(vec2(.026,.011),vec2(.082,.029),vec2(footprint));
    vec2 slope=.034*ripples(u*1.84)+.015*ripples(spin*u*3.47+11.);
    slope*=wet*detail;
    slope+=flow*vec2(.023,.055)+(vec2(grain,grit)-.5)*mix(.087,.012,wet);
    slope+=vec2(.021*sign(split),.047*sign(local.y))*bevel;
    vec2 m=uv+vec2(dot(slope,rightward.xz),dot(slope,look.xz))*vec2(.38,1.)*min(1.,7./d);
    vec3 ref=textureLod(reflected,clamp(m,.003,.997),.42+2.92*(1.-wet)+.62*grain).rgb;
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    float fres=.023+.977*pow(1.-sat(dot(n,-v)),5.);
    float rough=smoothstep(.29,.74,bed+.19*(grit-.5));
    vec3 color=vec3(.032,.036,.041)*(.51+seed)*(.64+.62*grit)*(.46+.93*rough);
    color+=ref*(.11+.95*wet)*(.094+1.23*fres)*(.63+.65*grit);
    color+=vec3(.078,.132,.179)*wet*fres*(.27+.54*grit);
    color+=vec3(.215,.261,.289)*bevel*grit*(.31+grain);
    color+=fire(p,n)*.153;
    color+=fireline(p,n,v)*(.26+wet*(.21+.53*fres));
    float bedrock=smoothstep(.15,.83,fbm(u*vec2(4.,11.)+.37*bed));
    float flint=noise(vec2(69.,131.)*u+.51*grit);
    float shard=smoothstep(.62,.85,.39*grain+.61*flint);
    color*=mix(.53,1.43,bedrock)*(.87+.22*flint);
    color+=vec3(.39,.5,.61)*shard*detail*bedrock*fres;

    // Stretch the beacon and flank fires into broken ribbons between the runners.
    vec2 axis=normalize(hub.xz-eye.xz);
    float angle=dot(v.xz,vec2(axis.y,-axis.x))+.79*slope.x;
    float streak=exp(-abs(angle)*34.)*smoothstep(.1,.76,dot(axis,v.xz));
    float sparkle=smoothstep(.54,.79,grit*.55+grain*.45);
    float verge=exp(-2.51*abs(abs(p.x)-2.84+.37*flow.x));
    float glint=smoothstep(.57,.84,.53*(flow.y+.5)+.28*grain+.19*bed);
    // Trace the mirrored view through the rows of fire pits on either bank.
    // A broad footprint at shallow angles softens the distant reflected glow.
    vec3 bounce=reflect(v,n);
    float bank=sign(bounce.x);
    float reach=max(0.,5.49-bank*p.x)/max(.044,abs(bounce.x));
    vec2 hit=p.yz+reach*bounce.yz;
    float offset=mod(hit.y+3.4+3.*bank,7.1)-3.55;
    float band=exp(-sq(offset/(.83+.029*reach))-sq((hit.x-1.29)/1.31));
    band*=smoothstep(0.,.61,reach)*smoothstep(.054,.235,abs(bounce.x))*smoothstep(-.013,.044,bounce.y);
    float broken=smoothstep(.28,.71,.39*rough+.49*(flow.y+.5)+.12*grit);
    color+=flame*band*wet*(.15+1.99*fres)*(.09+1.38*broken)*(.35+1.51*bedrock);
    color+=solar*(.53+rise()*2.38)*wet*streak*(.21+2.3*broken+1.13*sparkle+1.08*glint);
    color+=flame*wet*(.059+.74*sparkle)*pow(abs(v.x),1.42)*(.37+bed);
    color+=flame*wet*verge*glint*(.64+2.7*sparkle);
    color+=vec3(.11,.17,.22)*wet*glint*fres;
    float lanes=fbm(u*vec2(6.7,1.93)+1.4*flow);
    float gravel=smoothstep(.703,.782,lanes+.12*grain);
    float shards=pow(sat(lanes*.89+.35*grain+.16*flow.y),6.);
    color*=1.-(.83*gravel+.41*shards)*detail;
    color+=vec3(.136,.161,.192)*detail*shards*grain;
    color+=wet*flame*(.106+.823*glint)*shards*(.43+.75*verge);
    color+=wet*vec3(.36,.21,.128)*pow(grain,6.)*(.086+.85*glint);
    color*=1.-.86*trench;
    float occlusion=1.-.56*exp(-dot((p-hip).xz,(p-hip).xz)*1.33);
    vec3 q=shadowPoint(p);
    if(max(abs(q.x),abs(q.y))<1.)occlusion*=.39+.61*texture(shade,q*.5+.5+vec3(0,0,-.00068));
    frag=vec4(air(p,color*occlusion,v,d),1.);
}
