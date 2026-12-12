// Head coordinates below are in millimetres. Keep skin grain attached to
// the moving face and allow only the reflection to slide over the tear film.
float softPatch(vec2 point,vec2 size){
    vec2 p=point/size;
    return exp(-dot(p,p));
}

vec3 stare(vec2 p,vec3 n,vec3 v){
    float side=sign(p.x);
    vec2 globe=p-vec2(37.*side,.60*side);
    float shift=smoothstep(.72,1.04,t);
    float glance=smoothstep(9.78,10.44,t);
    vec2 aim=vec2(mix(-1.3,-4.1,shift)+glance*3.4,.64+.48*shift+1.4*glance);
    aim+=vec2(.17*sin(8.81*t),.12*sin(9.32*t));
    vec2 q=globe-aim;
    float r=length(q);
    float theta=atan(q.y,q.x);
    float fibre=noise(vec2(34.*theta,r*.29));
    float spoke=noise(vec2(83.*theta+fibre*2.,r));
    float ring=smoothstep(2.2,3.8,r)*(1.-smoothstep(5.2,6.6,r));
    vec3 iris=mix(vec3(.016,.017,.016),vec3(.132,.162,.169),
                  ring*(.28+fibre*.80+spoke*.38));
    iris+=vec3(.096,.051,.016)*softPatch(vec2(r-3.1,0.),vec2(.64,1.))*fibre;
    float pupil=1.-smoothstep(2.32,2.77,r+.32*spoke);
    iris=mix(iris,vec3(.002,.003,.004),pupil);
    float edge=smoothstep(7.,18.,abs(globe.x));
    float vein=pow(sat(1.-7.*abs(noise(p*vec2(.29,1.57))-.44)),2.)*edge;
    vec3 white=mix(vec3(.214,.163,.135),vec3(.117,.059,.059),sat(edge+vein));
    vec3 pigment=mix(iris,white,smoothstep(6.76,7.27,r));
    float shade=sat((4.6-globe.y+.11*side*globe.x)*.119);
    vec3 result=pigment*(.119+.413*shade)*(.64-.38*edge);
    vec3 reflection=reflect(v,n);
    float glint=pow(sat(dot(reflection,normalize(vec3(-.69,.36,1.)))),208.);
    result+=vec3(.74,1.03,1.28)*glint;
    result+=vec3(1.,.51,.21)*pow(sat(dot(reflection,normalize(vec3(.66,.27,1.)))),470.);
    result+=vec3(.035,.058,.071)*smoothstep(.0,.32,reflection.y);
    result+=vec3(.31,.38,.43)*softPatch(q-vec2(-2.2,1.85),vec2(.54,.38));
    return result;
}

// Torn skin above the left cheekbone with a branching dried streak below.
float laceration(vec2 p,float grit){
    vec2 q=p+vec2(61.,21.);
    float bend=2.2*sin(.19*q.y)+.94*sin(q.y*.53)+1.2*noise(p*.64);
    float scar=abs(q.x+.34*q.y+bend);
    float seam=(1.-smoothstep(.08,1.81,scar+grit*.58))*smoothstep(-10.,-5.,q.y);
    float root=softPatch(q,vec2(8.,4.));
    float spill=softPatch(q+vec2(-1.,1.),vec2(12.,9.));
    float gore=smoothstep(.52,.84,.27*grit+.4*root+.69*noise(q*.49)*spill);
    float stream=abs(q.x-3.8+.83*sin(q.y*.31)+.088*q.y+.9*grit);
    float trail=(1.-smoothstep(.38,1.79,stream))*smoothstep(-32.,-21.,q.y);
    float branch=abs(q.x-9.+.18*q.y+.91*sin(q.y*.58));
    trail+=.91*(1.-smoothstep(.06,1.22,branch))*smoothstep(-18.,-9.,q.y);
    float fresh=smoothstep(-3.,3.,q.y);
    return sat(gore+seam+trail*(1.-fresh)+spill*smoothstep(.68,.84,grit));
}

vec3 complexion(vec3 n,vec3 v,float oc){
    vec2 p=U.xy*1000.;
    if(M>1.78)return stare(p,n,v);
    vec2 uv=p+.22*U.z*1000.;
    vec2 orbit=vec2(abs(p.x)-37.,p.y-.60*sign(p.x));
    float arc=1.-pow(sat(abs(orbit.x)/18.5),2.);
    float y=orbit.y-.113*orbit.x;
    float socket=softPatch(vec2(orbit.x,y),vec2(24.,14.));
    float bag=softPatch(vec2(orbit.x,y+9.),vec2(19.,5.6));
    float crease=abs(y+6.6-arc*(-5.9));
    float line=exp(-crease*1.73)*smoothstep(-4.,6.,orbit.x+16.);
    float grain=hash(uv*vec2(2.19,2.71));
    float pore=noise(uv*2.35);
    float grit=fbm(uv*.78);
    float flush=fbm(uv*.081+grit*.24);
    float soot=smoothstep(.47,.725,fbm(uv*.19+grit*.56)*.56+grit*.27+flush*.22);
    float blood=laceration(p,grain+.44*(grit-.5));
    float bruise=softPatch(p+vec2(58.,21.),vec2(14.,11.));
    float crow=softPatch(vec2(orbit.x-22.,y),vec2(9.,6.));
    float furrow=sin(y*2.14-.52*orbit.x+1.05*sin(y)+grit*2.);
    float folds=pow(sat(furrow),4.)*crow+.61*line*socket;
    float eyebrow=M>1.60&&M<1.65?1.:0.;
    float lashes=M>1.65&&M<1.70?1.:0.;
    float tear=M>1.70?1.:0.;
    float rough=.22*grain+.39*pore+.41*grit;
    vec3 skin=C*(.52+.6*flush+.38*rough);
    skin=mix(skin,vec3(.218,.061,.038),sat(.41*bag+.7*bruise+.17*socket+.58*tear));
    skin*=1.-.56*folds;
    skin=mix(skin,vec3(.026,.017,.012),.76*soot);
    skin=mix(skin,vec3(.132,.008,.004)*(.29+grit),blood);
    float hair=noise(vec2(orbit.x*1.86-y,y*.12));
    skin*=1.-.81*eyebrow*smoothstep(.061,.524,hair);
    skin*=1.-.91*lashes;
    skin*=.54+.81*rough;
    vec3 grainNormal=vec3(grain-.5,pore-.5,grit-.5);
    n=normalize(n+grainNormal*(.21+.23*soot+.17*blood));
    vec3 r=reflect(v,n);
    vec3 cold=normalize(vec3(-.82,.53,.81));
    vec3 ember=normalize(vec3(.94,-.12,.21));
    float wrap=sat((dot(n,cold)+.24)/1.24);
    float glow=sat(dot(n,ember));
    float shine=.33+.22*grain+.43*blood+.89*tear;
    float shade=(.66+.34*oc)*(1.-socket*.49)*(1.-.7*smoothstep(5.,30.,p.y));
    float mask=1.-.55*smoothstep(29.,64.,-p.y);
    vec3 irradiance=vec3(.214,.216,.222)+vec3(.46,.606,.71)*wrap;
    irradiance+=vec3(1.99,.811,.372)*glow*glow;
    vec3 result=skin*irradiance;
    result+=vec3(.243,.35,.41)*pow(sat(dot(r,cold)),30.)*shine;
    result+=vec3(1.16,.52,.19)*pow(sat(dot(r,ember)),32.)*shine;
    result+=vec3(.175,.05,.024)*max(.0,glow-.51)*bag;
    result*=1.-.17*socket;
    return result*shade*mask;
}
