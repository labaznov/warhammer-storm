#version 430
#include
in vec2 uv;
out vec4 frag;
void main(){
    vec3 v=normalize(look+lens*(up*(uv.y*2.-1.)+rightward*((uv.x*2.-1.)*1.777778)));
    v.y*=mirror;
    vec2 p=v.xy/max(.14,-v.z);
    float h=max(.0,p.y);
    vec3 col=mix(vec3(.058,.096,.137),vec3(.002,.009,.017),smoothstep(.04,.65,h));
    vec2 q=p-vec2(.231,.318);
    float radius=.181;
    float dist=length(q)/radius;
    float corona=exp(-abs(dist-1.)*9.);
    vec3 sun=vec3(1.,.775,.311);
    col+=sun*(.14/(.13+dist*dist)+1.019*corona);
    col+=vec3(.44,.93,.8)*smoothstep(.994,1.,hash(floor(p*1261.)))*smoothstep(.13,.41,h);
    vec3 coal=vec3(1.,.181,.026);
    if(dist<1.){
        vec3 n=vec3(q/radius,sqrt(1.-dist*dist));
        vec2 st=n.xy*2.99+n.z*vec2(.45,.32)+vec2(.005*t,0.);
        float first=fbm(st*1.67);
        float b=fbm(st*3.93+1.6*first+.033*t);
        float crust=fbm(st*11.41+first*3.5+b*.39);
        float fine=fbm(st*63.21+b*4.);
        float seam=abs(crust-.52);
        float faults=pow(1.-smoothstep(.0,.121,seam),4.);
        float fissure=smoothstep(.376,.62,first+.12*(fine-.5))*faults;
        float light=max(0.,dot(n,normalize(vec3(.71,-.54,-.54))));
        float heat=pow(smoothstep(.003,.71,light+.42*(b-.45)),2.0);
        col=vec3(.001,.003,.006)*(.46+1.68*b);
        col+=vec3(.03,.016,.009)*(first+crust)*smoothstep(.45,.71,b);
        col+=coal*(fissure*.63+.051*max(.0,fine-.46))*(heat*2.56+.067);
        col+=coal*heat*(1.46*b+.88*fine+.3*crust);
        col+=vec3(1.,.385,.062)*pow(dist,14.)*(.142+light*2.8);
        col+=sun*pow(dist,103.)*1.64;
    }
    col+=coal*.387*corona;
    col+=sun*exp(-abs(dist-1.)*120.)*2.39;
    vec2 c=vec2(p.x*3.1,p.y*6.66)+vec2(t*.026,-t*.008);
    float cells=fbm(c+vec2(fbm(c*1.24),.4));
    float shelf=fbm(c*2.1+cells*2.04+vec2(.0,.02*t));
    float cover=smoothstep(.361,.647,cells*.61+.49*shelf+.106*smoothstep(.18,.74,h)-.44*(1.-smoothstep(.91,1.56,dist)));
    float bolt=exp(-9.*length((p-vec2(region*.287+.033,.29))*vec2(1.,.51)));
    vec3 cloud=mix(vec3(.016,.039,.045),vec3(.117,.142,.112),smoothstep(.78,.365,shelf)*exp(-h*2.9));
    cloud+=vec3(.56,.82,1.34)*storm*bolt*(.31+1.4*shelf);
    col=mix(col,cloud,cover*.99);
    float haze=exp(-h*(6.33+cells*3.));
    col+=coal*exp(-abs(p.y-.076)*9.)*(.084+cells*.423)*(.5+.5*noise(p*6.53));
    col+=fog(v)*haze*(1.16+.49*shelf)*(.2+.8*smoothstep(.72,1.04,dist));
    col+=sun*.154*exp(-abs(p.y-.076)*17.)*(.2+.8*cells);
    col+=storm*bolt*vec3(.25,.51,.73);
    // A dense moving rain shelf hides the corona as the lens descends.
    vec2 wind=vec2(1.76*p.x+.13*t,p.y*3.13-.05*t);
    float billow=fbm(wind+vec2(.55,.14)*fbm(wind*3.14));
    float high=fbm(wind*5.7+billow*.61);
    float veil=smoothstep(.04,.82,billow*.71+high*.29);
    float depth=front()*(4.67+2.6*veil-.84*high)+.61*smoothstep(.8,2.54,t)*veil;
    vec3 sheet=mix(vec3(.002,.006,.009),vec3(.055,.127,.147),pow(veil,2.6));
    sheet+=vec3(.052,.097,.113)*haze+.96*storm*vec3(.24,.51,.73)*(.28+veil*bolt);
    col=mix(sheet,col,exp(-depth));
    frag=vec4(col,1.);
}
