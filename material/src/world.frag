#version 430
#include
in vec3 P,N,C,U;
flat in float M;
out vec4 frag;
uniform sampler2DShadow shade;
uniform sampler2D scars;
// Distance to a gouge made by a glancing strike.
float groove(vec2 p,vec2 a,vec2 b,float radius,float grit){
    vec2 h=b-a;
    float t=sat(dot(p-a,h)/dot(h,h));
    float w=radius*pow(max(.00001,4.*t*(1.-t)),.67);
    return 1.-smoothstep(w*.13,w+.00059,length(p-mix(a,b,t))+.0012*(grit-.5));
}
float bruise(vec2 p,vec2 center,float size,float grain){
    float r=distance(p,center)/size+grain*.42;
    return (1.-smoothstep(.62,1.52,r))*(.61+.56*grain);
}
void finish(inout vec3 color,inout vec3 n,inout float spec){
    bool bell=M>2.&&M<2.5;
    bool helmet=M>.2&&M<.26;
    bool chest=M>.3&&M<.36;
    bool boot=M>.4&&M<.46;
    bool paint=color.b>1.55*color.r&&color.b>.066;
    bool gilt=color.r>color.b*1.89&&color.g>.074;
    float side=M<2.15?1.:-1.;
    vec2 uv=U.xy+U.z*vec2(.34,.511);
    if(bell)uv=vec2(atan(U.x*side,U.z)*.36,U.y+.11*U.z);
    if(boot)uv=vec2(atan(U.x,U.z)*.224,U.y);
    if(helmet||chest)uv=vec2(atan(U.x,U.z)*(chest?.47:.19),U.y+.137*U.z);
    float cap=bell?smoothstep(.204,.315,U.y):helmet?smoothstep(.113,.184,U.y):0.;
    vec2 p=uv+vec2(.167,.319)+M*vec2(3.43,4.76);
    vec2 crown=U.xz+M*vec2(3.43,4.76);
    if(abs(M-1.72)<.01){
        p=vec2(U.z+.43*U.x,U.y+.52*U.x)+.423;
    }
    vec4 wear=texture(scars,p);
    vec4 fine=texture(scars,spin*p*2.83+.47);
    if(bell||helmet){
        wear=mix(wear,texture(scars,crown),cap);
        fine=mix(fine,texture(scars,spin*crown*2.83+.47),cap);
        p=mix(p,crown+vec2(.167,.61),cap);
    }
    float grain=hash(p*874.);
    float chips=fbm(p*67.);
    float age=fbm(p*8.46+chips*.071);
    float dust=fbm(p*vec2(64.,4.)+chips*.129);
    float grit=chips*.75+grain*.25;
    float cut=max(wear.x*1.25,fine.x*.97);
    float edge=0.;
    float impact=0.;
    if(bell){
        float trim=abs(abs(U.x*side+.113)-.042);
        edge=exp(-trim*123.)+exp(-abs(U.y+.15)*72.);
        if(side<0.){
            cut=max(cut,groove(uv,vec2(-.054,.211),vec2(.224,-.032),.0042,grit));
            cut=max(cut,groove(uv,vec2(.051,.14),vec2(.163,.035),.0017,grain));
            cut=max(cut,groove(uv,vec2(.147,.045),vec2(.218,-.044),.0015,grain));
            impact=bruise(uv,vec2(.081,.109),.026,grit)+bruise(uv,vec2(.097,.107),.009,grain);
        }else{
            cut=max(cut,groove(uv,vec2(.196,.238),vec2(.057,.025),.0032,grain));
            cut=max(cut,groove(uv,vec2(.181,.166),vec2(.088,.04),.0025,grain));
            cut=max(cut,groove(uv,vec2(.23,-.074),vec2(.425,.058),.006,grain));
            impact=bruise(uv,vec2(.21,-.062),.031,grit);
        }
    }
    if(helmet){
        float border=abs(U.y+.018-.079*pow(sat(abs(atan(U.x,U.z))/.865),1.81));
        edge=exp(-border*145.);
        if(M>.235)edge=max(edge,exp(-abs(abs(U.x)-.123)*106.)+.62*exp(-abs(U.y+.19)*86.));
        if(M>.225&&M<.235)edge=exp(-abs(abs(U.x)-.058)*210.);
        impact=bruise(uv,vec2(.127,.12),.016,grain);
        cut=max(cut,groove(uv,vec2(-.105,.06),vec2(-.045,.121),.003,grain));
        cut=max(cut,groove(uv,vec2(.149,.135),vec2(.106,.06),.0038,grain));
        cut=max(cut,groove(uv,vec2(-.095,-.09),vec2(-.058,-.043),.0025,grain));
        cut=max(cut,groove(uv,vec2(.041,.185),vec2(.128,.061),.0028,grain));
        edge+=.15*exp(-abs(U.y-.058)*65.);
    }
    if(chest){
        cut=max(cut,groove(uv,vec2(-.168,.171),vec2(.044,.014),.0032,grain));
        edge=exp(-abs(U.y-.38)*71.);
    }
    if(boot){
        edge=exp(-abs(U.y-.057)*65.)+exp(-abs(U.y-.5)*68.);
        impact=bruise(uv,vec2(-.061,.193),.026,grit);
        cut=max(cut,groove(uv,vec2(-.172,.147),vec2(.123,.274),.0049,grain));
    }
    float soot=smoothstep(.42,.79,.27*age+.28*chips+.45*dust);
    float mud=(1.-smoothstep(.12,.78,P.y))*(.22+.73*soot);
    float grime=clamp(.19+.68*soot+.41*(1.-age)+.14*(1.-grain),.03,.86);
    color*=1.273-.814*grime;
    color*=mix(vec3(.71,.81,1.),vec3(1.13,1.01,.92),age);
    color=mix(color,vec3(.057,.038,.019),mud*.82);
    float patches=fbm(p*21.6+vec2(.042,.027)*chips);
    float tear=fbm(p*113.5+grit*.17);
    float flake=grit*.72+age*.28+.241*edge+wear.b*.54+impact*.437;
    float blow=smoothstep(.625,.772,patches*.58+tear*.42+.075*edge);
    flake+=.273*blow;
    float primer=smoothstep(.668,.741,flake);
    float bare=smoothstep(.729,.822,flake);
    float distress=paint||gilt||bell||boot||M>1.7?1.:.63;
    float line=smoothstep(.10,.51,cut);
    float scratch=max(smoothstep(.56,.90,cut),max(wear.g,fine.g*.86));
    color=mix(color,vec3(.012,.009,.007),distress*max(.89*line,primer*.93));
    vec3 alloy=mix(vec3(.125,.116,.097),vec3(.468,.521,.54),grit);
    if(gilt){
        alloy*=vec3(1.,.823,.53);
        color*=vec3(1.11,1.08,.98);
    }
    color=mix(color,alloy,distress*max(scratch,bare)*(.51+.47*grain));
    color*=1.-.77*smoothstep(.47,.86,impact);
    color+=vec3(.12,.112,.089)*smoothstep(.26,.41,impact)*(1.-smoothstep(.42,.51,impact))*grain;
    if(boot)color+=vec3(.07,.061,.014)*mud*wear.b;
    // Wet paint remains diffuse. Cold highlights belong to chips, thin films and isolated beads.
    float bead=wear.a*smoothstep(.29,.64,age);
    // Surface gradient in metres. A gouge has an unlit wall and a raised lip.
    float pits=fbm(p*174.+chips*.218);
    float scale=1.-smoothstep(3.3,6.6,length(eye-P));
    float height=.00042*chips+.00068*pits+.00088*bead
        -.00051*primer-.00039*bare-.00074*line+.00027*wear.y-.00164*impact;
    vec3 dx=dFdx(P),dy=dFdy(P);
    vec3 s=cross(dy,n),tangent=cross(n,dx);
    float det=dot(dx,s);
    vec3 slope=(dFdx(height)*s+dFdy(height)*tangent)*sign(det)/max(1e-10,abs(det));
    n=normalize(n-scale*slope*min(1.,1.24/max(.0001,length(slope))));
    color*=mix(1.,.51+.91*pits,scale);
    vec3 perturb=vec3(grain-.5,hash(p.yx*527.)-.5,grit-.5);
    n=normalize(n+perturb*(.102+.36*primer+.412*bead+.19*line));
    spec=(paint?.048:(gilt?.36:.131))*(1.-.76*grime)+.65*max(bare,scratch)+bead*.91;
}
float visibility(vec3 p,vec3 n){
    vec3 uvw=shadowPoint(p+n*.004)*.5+.5;
    if(any(greaterThan(abs(uvw-.5),vec3(.495))))return 1.;
    float result=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        result+=texture(shade,uvw+vec3(vec2(i,j)*.00082,-.00059));
    }
    return result/9.;
}
// Smith-masked Trowbridge-Reitz microfacets. Only the exposed alloy is conductive.
vec3 ggx(vec3 n,vec3 e,vec3 l,vec3 f0,float roughness){
    float nv=max(.0001,dot(n,e)),nl=sat(dot(n,l));
    vec3 h=normalize(l+e);
    float nh=sat(dot(n,h)),eh=sat(dot(e,h)),a=roughness*roughness;
    float q=nh*nh*(a*a-1.)+1.;
    float d=a*a/(3.141593*q*q);
    float g=.5/max(.001,nl*sqrt(nv*nv*(1.-a*a)+a*a)+nv*sqrt(nl*nl*(1.-a*a)+a*a));
    return nl*d*g*(f0+(1.-f0)*pow(1.-eh,5.));
}
void main(){
    vec3 r=P-eye*vec3(1,mirror,1);
    float d=length(r);
    vec3 v=r/d;
    if(M>=3.9){
        float gain=M>4.5?smoothstep(.22,1.,d):1.;
        if(M>5.5)gain*=exp(-5.3*U.x*U.x)*smoothstep(0.,.42,U.y);
        if(M>4.5&&M<5.5)gain*=(.38+2.55*U.y*(1.-U.y))*(1.+1.78*smoothstep(2.4,4.,t))*(1.-.61*smoothstep(4.95,6.99,t));
        vec3 tone=C;
        if(M>4.5&&M<5.5)tone=mix(C,vec3(.448,.98,.374)*C.g,.49*smoothstep(4.5,5.45,t));
        frag=vec4(tone*gain,1.);return;
    }
    if(M>.5&&M<1.5){
        frag=vec4(air(P,C*exp(-.026*max(0.,d-4.)),v,d),1);return;
    }
    vec3 n=normalize(N);
    if(dot(n,v)>0.)n=-n;
    // The paint, raw metal and water share one moving bank of cloud.
    float cover=front()*smoothstep(3.76,5.98,t)*(1.-.59*storm);
    float shadeLevel=smoothstep(.005,.505,cover)*(1.-sat(flash));
    bool droplet=abs(M-1.87)<.002;
    if(droplet){
        float border=pow(1.-sat(dot(-v,n)),2.);
        vec3 cloud=reflect(v,n);
        float sky=smoothstep(.22,.86,cloud.y);
        float sheen=pow(sat(dot(normalize(vec3(-.69,.67,.22)),cloud)),9.);
        float glint=pow(sat(dot(normalize(vec3(.58,.75,-.42)),cloud)),13.);
        vec3 water=vec3(.013,.029,.03)+vec3(.54,.79,.83)*(.35*border+.39*sky+1.94*sheen+2.6*glint);
        float skyLight=mix(.13,1.,sky)*(.27+.73*visibility(P,n));
        water*=mix(.45+.44*skyLight,.027+.072*skyLight,shadeLevel);
        frag=vec4(air(P,water+fire(P,n)*.14,v,d),1.);
        return;
    }
    vec3 color=C;
    vec2 a=U.xy+U.z*vec2(.61,.747);
    bool rock=M>2.5;
    float scale=rock?1.:5.3;
    float stain=fbm(a*scale*4.);
    float grit=hash(a*scale*87.);
    float spec=1.;
    if(rock){
        vec2 st=(P.xy+P.z*vec2(.73,.38))*vec2(2.4,5.);
        float bed=fbm(st*2.7+stain*.37);
        float cracks=abs(bed-.484);
        vec3 chips=vec3(fbm(st*6.8),fbm(st*6.8+7.13),fbm(st*6.8-11.98))-.5;
        n=normalize(n+chips*1.87+vec3(grit-.5,hash(a*57.)-.5,.0)*.33);
        color*=mix(.121,1.8,smoothstep(.011,.09,cracks))*(.21+stain*1.35);
        color+=vec3(.038,.041,.016)*smoothstep(.59,.82,bed)*max(0.,n.y);
        spec=.13+.33*grit;
    }else{
        finish(color,n,spec);
    }
    float shadow=rock?1.:visibility(P,n);
    vec3 rim=normalize(vec3(.58,.42,-.95));
    vec3 ray=reflect(v,n);
    float fres=pow(1.-sat(dot(-v,n)),4.);
    float gilt=smoothstep(.1,.32,color.r-color.b)*smoothstep(.055,.108,color.g);
    float visor=M>.19&&M<.28?1.:0.;
    color*=mix(vec3(1.),vec3(1.13,1.08,.96),visor);
    float conductor=rock?.02:max(.82*gilt,.68*smoothstep(.19,.7,spec));
    float rough=mix(.718,.235,smoothstep(.0,.79,spec));
    float env=sat(n.y*.55+.46);
    vec3 f0=mix(vec3(.027),color,conductor);
    vec3 ambient=mix(vec3(.054,.059,.046),vec3(.221,.287,.327),env);
    vec3 cool=vec3(.82,.994,1.127);
    vec3 sunset=vec3(2.177,1.983,1.033);
    vec3 bounced=vec3(.225,.227,.189)*max(0.,dot(n,normalize(vec3(.87,.41,.69))));
    vec3 light=ambient+bounced+cool*(shadow*sat(dot(n,key)))+sunset*sat(dot(n,rim));
    light+=storm*vec3(.6,.95,1.7)*sat(n.y+.48);
    light+=fire(P,n);
    vec3 lit=color*light*(1.-conductor*.57);
    lit+=ggx(n,-v,key,f0,rough)*cool*shadow*1.94;
    lit+=ggx(n,-v,rim,f0,max(.31,rough*.78))*sunset*1.7;
    lit+=ggx(n,-v,normalize(source-P),f0,rough)*vec3(4.,1.4,.42)*flash/(.14+dot(source-P,source-P));
    float sky=smoothstep(-.064,.21,ray.y);
    lit+=mix(f0,vec3(1.),fres)*mix(vec3(.026,.028,.022),vec3(.228,.269,.273),sky)*(.15+.73*spec);
    lit+=sunset*pow(sat(dot(ray,rim)),12.)*fres*.48;
    if(!rock){
        vec3 furnace=normalize(vec3(.985,.49,.032));
        vec3 bounce=vec3(2.94,.76,.177)*(.7+.31*sin(.96*t)+.18*noise(vec2(t*4.12,1.)));
        float falloff=smoothstep(.72,2.52,P.y);
        float edgeLight=pow(sat(dot(n,furnace)),2.68);
        float warm=(.317+.632*visor)*falloff;
        lit+=warm*bounce*(vec3(.132,.073,.038)*edgeLight+color*edgeLight+ggx(n,-v,furnace,f0,max(.31,rough*.78)));
        lit+=warm*bounce*edgeLight*(.126+.213*fres)*(.414+.586*grit);
        lit+=vec3(.024,.005,.0004)*visor*exp(-abs(U.y+.034)*61.);
    }
    lit*=mix(.27,1.,smoothstep(.0,.37,P.y));
    if(!rock){
        vec3 fill=normalize(vec3(.47,.68,.89));
        lit+=color*vec3(.39,.443,.525)*(.1+.9*sat(dot(n,fill)));
        lit+=vec3(.95,.48,.21)*pow(1.-sat(dot(n,-v)),3.6)*smoothstep(.056,.76,n.x)*.14;
    }
    // Entering the rain curtain: the front falls into shadow while the wet lip picks up sky light.
    vec3 cold=vec3(.196,.246,.316);
    float edgeLight=pow(1.-sat(dot(n,-v)),3.1);
    float top=pow(sat(dot(n,normalize(vec3(-.44,.63,-.69)))),3.);
    vec3 back=vec3(.34,.605,.765)*(top*.45+edgeLight*.36)*(.35+.65*grit);
    vec3 lamp=fire(P,n)*(.112+.863*color)+flash*vec3(.031,.01,.002);
    vec3 night=lit*cold+(rock?.24:.73)*back+lamp;
    night+=ggx(n,-v,normalize(vec3(.58,.65,-.62)),f0,rough)*vec3(.48,.83,.97)*1.6;
    // Low reflection from a bank of cloud across the water. Keep contact shadows.
    if(!rock){
        vec3 bank=normalize(vec3(-.84,.37,.59));
        float angle=sat(dot(n,bank));
        float lift=.63*smoothstep(.04,.44,P.y)*(1.-.51*smoothstep(1.48,2.4,P.y));
        vec3 reflected=vec3(.39,.57,.80)*(.085+.915*angle);
        night+=lift*(reflected*(.047+1.22*color)+vec3(.018,.021,.027)*env);
        night+=lift*ggx(n,-v,bank,f0,max(.38,rough))*.48;
    }
    lit=mix(lit,night,cover);
    if(rock)lit*=.309;
    else lit*=.57+.43*shadow;
    // The tattered overcast reflects in worn edges, leaving deep paint matte.
    if(!rock){
        bool panel=abs(M-1.72)<.01;
        float bronze=smoothstep(.04,.18,C.r-C.b)*smoothstep(.067,.12,C.g);
        float enamel=smoothstep(.034,.12,C.b-C.r);
        vec3 glaze=normalize(mix(normalize(N)*sign(dot(N,n)),n,.44));
        vec3 backlight=normalize(vec3(.74,.59,-.41));
        vec3 stripe=reflect(v,glaze);
        float boundary=pow(1.-sat(dot(-v,glaze)),3.3);
        float shine=pow(sat(dot(normalize(vec3(-.72,.44,.402)),stripe)),10.);
        float leaf=smoothstep(.39,.8,spec);
        float fillLight=sat(dot(glaze,normalize(vec3(.18,.67,.91))));
        float specMask=.36+.64*grit;
        float mark=step(.16,C.r)*step(.15,C.b);
        float edgeSharp=pow(sat(dot(glaze,backlight)),3.);
        vec3 sheet=vec3(.69,.955,.987);
        float edgeStrip=pow(sat(dot(stripe,backlight)),12.);
        float lightLine=exp(-abs(stripe.y-.49)*18.)*sat(-stripe.x);
        vec3 glint=sheet*(.26*lightLine+.63*edgeStrip+.34*shine)*(.26+.74*specMask);
        vec3 weather=sheet*(boundary*(.023+.196*specMask)+edgeSharp*.14)*(.44+.56*shadow);
        vec3 volume=vec3(.29,.50,.61)*enamel*color*(.14+.7*fillLight);
        vec3 aged=vec3(1.,.817,.45)*(.123+.487*fillLight+.25*shine);
        aged+=vec3(.347,.321,.194)*edgeStrip;
        float luster=pow(sat(dot(glaze,normalize(vec3(-.49,.73,.719)))),3.);
        float finish=smoothstep(3.1,5.25,t);
        // The softbox wraps the silhouette. Flat paint sees the dark underside of the cloud.
        float contrast=smoothstep(4.2,5.3,t);
        float falloff=smoothstep(.195,1.355,P.y);
        float ash=fbm(a*13.4+stain*.14);
        float softbox=pow(sat(dot(normalize(vec3(-.84,.438,-.067)),stripe)),48.);
        float ribbon=pow(sat(dot(normalize(vec3(.58,.359,-.637)),stripe)),29.);
        float horizon=exp(-abs(stripe.y-.22)*29.)*sat(-stripe.x);
        vec3 soft=vec3(.69,.929,1.)*(.25*softbox+.336*ribbon+.13*horizon)*specMask;
        vec3 glints=soft*mix(.45,1.4,leaf)+sheet*pow(edgeStrip,4.)*specMask*.26;
        vec3 finishLayer=glints*falloff*(.54+.46*shadow);
        finishLayer+=sheet*(.38+.99*grit)*leaf*(.23+fillLight*.32)*falloff;
        float zinc=1.-.86*bronze;
        lit+=finish*finishLayer*zinc;
        vec3 polish=glint*(.246+2.2*leaf)+weather+leaf*sheet*(.85*fillLight+.4*shadow);
        if(panel){
            vec3 linear=color*(vec3(.178,.237,.268)+vec3(.32,.44,.47)*fillLight+fire(P,n));
            linear+=mark*shine*sheet*.27;
            vec3 face=linear+vec3(.006,.007,.008)*smoothstep(.17,.8,env);
            lit=mix(lit,face,.91*(1.-bronze));
            polish+=sheet*(.11*luster+.05*boundary)*specMask;
        }
        // Preserve the photometric separation of bronze and cobalt in shadow.
        vec3 lift=volume+bronze*(aged*(color+.064)+vec3(.16,.103,.015)*luster);
        lit*=mix(vec3(1.),vec3(.72,.975,.766),enamel*.74*finish);
        lit+=mix(.26,1.,finish)*(lift+polish*(.42+.58*finish)*(.5+.5*shadow));
        float glare=smoothstep(.14,.66,max(lit.g,lit.b));
        vec3 grade=vec3(.81,1.,.945);
        grade=mix(grade,vec3(1.,.958,.897),bronze);
        float tonality=mix(1.,.47+.235*ash+.195*fillLight,falloff);
        tonality=mix(tonality,.52+.23*ash+.143*luster,bronze);
        float keyLight=mix(tonality,1.,glare*.37+leaf*.54);
        if(panel && bronze<.1)keyLight=mix(.40+.125*fillLight+.13*ash,1.,leaf);
        lit*=mix(vec3(1.),grade*keyLight,(.25+.75*contrast)*(1.-sat(flash)));
        if(panel)lit+=sheet*(horizon+.88*edgeStrip)*.065*specMask;
        lit+=finish*glints*falloff*.42;
        float window=smoothstep(4.44,5.28,t)*(1.-smoothstep(5.96,7.36,t));
        float distanceFill=smoothstep(3.,4.57,d);
        vec3 veil=vec3(.012,.026,.037);
        float broad=sat(dot(glaze,normalize(vec3(.82,.354,.267))));
        float scratch=smoothstep(.33,.9,spec);
        lit*=1.-.142*window*(.61+.39*bronze);
        lit=mix(lit,lit*vec3(.7,.63,.54),scratch*.65);
        lit+=veil*(panel?1.01:.23)*distanceFill*(.46+.47*env);
        lit+=vec3(.005,.010,.019)*enamel*finish*(.15+.66*broad);
        lit+=vec3(.008,.015,.022)*.76*distanceFill*(1.-smoothstep(1.7,2.1,P.y))*smoothstep(.42,1.2,P.y);
        lit+=glints*.48*distanceFill;
        lit+=vec3(.167,.207,.19)*pow(broad,6.)*smoothstep(.76,.97,grit)*finish;
        float fleck=smoothstep(.22,.84,spec)*(1.-sat(flash))*(1.-.75*bronze);
        float reflectance=.568+min(.8,1.45*boundary+pow(grit,8.)*.25+edgeStrip*.61);
        lit*=mix(1.,min(1.,reflectance),fleck*(1.-.31*distanceFill));
        float edge=max(edgeStrip,max(softbox,ribbon));
        float incident=.158+.255*edge+.231*boundary;
        float exposed=smoothstep(.205,.51,spec)*(1.-.205*bronze);
        lit*=mix(1.,min(1.,incident),exposed*shadeLevel);
        float relief=shadeLevel*smoothstep(.21,.98,spec);
        float residual=.067+.15*edge+.092*boundary;
        lit+=relief*(1.-bronze)*vec3(.008,.010,.011)*(.4+.6*fillLight);
        lit*=vec3(1.)+shadeLevel*bronze*vec3(.205,.153,.106);
        lit+=vec3(.0003,.0008,.0015)*window*enamel;
        lit*=mix(1.,residual/max(residual,lit.g),relief*(1.-.72*bronze));
        float hot=max(0.,lit.g-.16);
        float shoulder=.26+.045*fillLight-.16*bronze;
        float printLight=(.16+hot/(1.+hot/shoulder))/max(.16,lit.g);
        lit*=mix(1.,printLight,finish*(1.-sat(flash))*(1.-smoothstep(1.92,2.35,P.y))*(1.-.7*distanceFill));
    }
    frag=vec4(air(P,lit,v,d),1.);
}
