#version 430
#include
in vec3 P,N,C,U;
flat in float M;
flat in float stamp;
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
    // Rigid chart origin per suit, different scars along the left leg.
    float id=stamp+(boot&&M>.43?5.:0.);
    vec2 shift=fract(stamp*vec2(.618034,.414214)+id*vec2(.27337,.15288));
    vec2 scar=(shift-.5)*vec2(.25,.095);
    float cap=bell?smoothstep(.204,.315,U.y):helmet?smoothstep(.113,.184,U.y):0.;
    vec2 p=uv*1.41+vec2(.167,.319)+M*vec2(3.43,4.76);
    vec2 crown=U.xz+M*vec2(3.43,4.76);
    if(abs(M-1.72)<.01){
        p=vec2(U.z+.43*U.x,U.y+.52*U.x)+.423;
    }
    p+=shift;
    crown+=shift;
    uv+=scar;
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
        impact=.47*bruise(uv,vec2(-.061,.193),.014,grit)*smoothstep(.41,.69,age);
        vec2 scuff=vec2(uv.x*sign(U.x+.001),uv.y);
        float pit=fbm(p*26.+3.7*age);
        edge+=.54*exp(-abs(U.y-.093)*90.)+.49*exp(-abs(U.y-.343)*71.);
        cut=max(cut,groove(scuff,vec2(-.172,.147),vec2(.123,.274),.0029,grain)*smoothstep(.39,.66,pit));
        cut=max(cut,groove(scuff,vec2(-.43,.31),vec2(-.57,.246),.0029,grain));
        cut=max(cut,groove(scuff,vec2(-.537,.207),vec2(-.602,.299),.0025,grain));
    }
    float seam=fbm(p*117.+.29*chips);
    float patina=fbm(p*68.+seam*.51);
    float soot=smoothstep(.42,.79,.27*age+.28*chips+.45*dust);
    float mud=(1.-smoothstep(.12,.78,P.y))*(.22+.73*soot);
    float grime=clamp(.19+.68*soot+.41*(1.-age)+.14*(1.-grain),.03,.86);
    color*=1.308-.928*grime;
    color*=.51+.948*seam;
    color+=vec3(.127,.049,.011)*smoothstep(.607,.72,patina)*smoothstep(.27,.73,age);
    color*=mix(vec3(.71,.81,1.),vec3(1.13,1.01,.92),age);
    color=mix(color,vec3(.057,.038,.019),mud*.82);
    float patches=fbm(p*21.6+vec2(.042,.027)*chips);
    float tear=fbm(p*113.5+grit*.17);
    float flake=grit*.54+age*.202+.23*patina+.205*edge+wear.b*.44+impact*.361;
    float blow=smoothstep(.625,.772,patches*.58+tear*.42+.075*edge);
    flake+=.226*blow;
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
    float rainline=noise(p*vec2(389.,17.)+.79*chips);
    float stream=smoothstep(.734,.95,rainline)*smoothstep(.41,.88,dust);
    // Irregular pinned drops refract the base coat along their lower meniscus.
    vec2 cell=p*vec2(74.,51.);
    vec2 idrop=floor(cell);
    vec2 delta=fract(cell)-.5+.32*(vec2(hash(idrop),hash(idrop+13.4))-.5);
    float radius=.063+.175*hash(idrop+19.);
    float footprint=length(fwidth(cell));
    float arc=length(delta*vec2(1.,1.43))/radius;
    float meniscus=exp(-sq((arc-.879)*6.7));
    float droplet=smoothstep(.61,.86,hash(idrop+7.))
        *(1.-smoothstep(.12,.79,footprint));
    float drop=1.-smoothstep(.1,1.05,arc);
    float bead=wear.a*smoothstep(.29,.64,age)+.27*stream+droplet*(.84*drop+.24*meniscus);
    color*=1.-droplet*(.31*meniscus+.23*drop);
    color*=1.-.24*stream;
    // Surface gradient in metres. A gouge has an unlit wall and a raised lip.
    float pits=fbm(p*174.+chips*.218);
    float scale=1.-smoothstep(3.3,6.6,length(eye-P));
    float height=.00042*chips+.00068*pits+.00088*bead
        +.00026*stream-.00051*primer-.00039*bare-.00074*line+.00027*wear.y-.00164*impact;
    vec3 dx=dFdx(P),dy=dFdy(P);
    vec3 s=cross(dy,n),tangent=cross(n,dx);
    float det=dot(dx,s);
    vec3 slope=(dFdx(height)*s+dFdy(height)*tangent)*sign(det)/max(1e-10,abs(det));
    n=normalize(n-scale*slope*min(.58,.68/max(.0001,length(slope))));
    color*=mix(1.,.51+.91*pits,scale);
    vec3 perturb=vec3(grain-.5,hash(p.yx*527.)-.5,grit-.5);
    n=normalize(n+perturb*(.102+.36*primer+.412*bead+.19*line));
    spec=(paint?.048:(gilt?.36:.131))*(1.-.76*grime)+.65*max(bare,scratch)+bead*.81;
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

// Convex tinted lenses with a reflected, burning gothic skyline.
vec3 ocular(vec3 r,float facing){
    vec2 uv=U.xy/.039;
    float q=length(uv);
    vec2 a=uv*vec2(.79,.83)+.39*r.xy+vec2(.094*t,-.04);
    float roof=.27*fbm(a.xx*6.)-.33+.021*sin(a.x*47.);
    vec3 glass=vec3(.081,.022,.009)*(.27+.66*fbm(a*5.31));
    float fireline=exp(-abs(a.y-roof)*3.66);
    glass+=vec3(1.38,.321,.061)*fireline*(.83*fbm(a*vec2(13,4)-t*.64)+.052);
    glass+=vec3(.076,.097,.117)*smoothstep(.2,.8,a.y);
    for(int j=0;j<3;j++){
        float spacing=3.+1.8*j;
        float id=floor(a.x*spacing+float(j)*13.7);
        float w=abs(fract(a.x*spacing+float(j)*13.7)-.5);
        float h=hash(vec2(id,float(j)));
        float high=roof+.37*h-.223*j+.424*max(0.,1.-4.17*w)*h;
        float mask=1.-smoothstep(high-.008,high+.008,a.y);
        float barricade=smoothstep(.41,.37,w)+step(.925,fract(w*9.));
        vec3 stone=vec3(.013,.009,.005)+vec3(.134,.049,.01)*w*w;
        float win=step(.53,fract((a.y+2.)*21.))*step(.59,fract(a.x*spacing*4.));
        stone+=win*step(.808,hash(floor(a*vec2(23.,12.))))*vec3(.369,.092,.008);
        glass=mix(glass,stone,mask*sat(barricade));
    }
    float streak=abs(a.y-.54-.36*a.x);
    glass+=vec3(.137,.198,.24)*pow(max(0.,1.-streak*12.),4.)*.58;
    glass+=vec3(.94,.514,.126)*pow(sat(dot(normalize(vec3(.23,.26,1)),r)),339.)*.53;
    glass+=vec3(.51,.81,1.)*pow(sat(dot(normalize(vec3(-.61,.64,.91)),r)),110.);
    glass*=.54+.46*smoothstep(1.,.58,q);
    glass+=vec3(.396,.236,.117)*exp(-abs(q-.94)*84.);
    glass+=vec3(.346,.107,.033)*exp(-abs(a.y-roof-.19)*7.)*noise(a*vec2(11.,8.))*.61;
    float firelight=pow(sat(fbm(a*vec2(12.,3.1)+t*.16)*1.59),3.)*fireline;
    glass+=vec3(1.58,.397,.088)*firelight*smoothstep(.058,.148,glass.r);
    glass+=vec3(.05,.074,.086)*smoothstep(.19,.62,uv.y);
    return glass*(.77+.28*hash(uv*116.))+texture(scars,uv*.3).x*.08;
}

//SKIN
//TEXTILE
// The ruined nave has a long opening to the sky on one side and rows of
// orange lancets on the other. These remain world locked as the camera turns.
vec3 armourLight(vec3 n,vec3 geom,vec3 v,vec3 color,float oc,float grit,float spec){
    vec3 ray=reflect(v,normalize(mix(geom,n,.69)));
    float lower=1.-smoothstep(.59,1.22,P.y);
    float roll=1.-sat(dot(geom,-v));
    float face=pow(sat(dot(n,normalize(vec3(-.43,.68,.77)))),1.7);
    float bright=smoothstep(.068,.45,max(color.r,color.b));
    float metal=.17+.78*bright+.26*spec+.38*pow(roll,2.);
    vec3 sky=vec3(.69,.86,1.);
    vec3 flame=vec3(1.,.51,.218);
    float shaft=exp(-sq((ray.x+.82)*12.)-sq((ray.y-.36)*2.3));
    float arch=exp(-sq((ray.x-.809)*12.4)-sq((ray.y-.138)*2.44));
    float heaven=pow(sat(dot(ray,normalize(vec3(.18,.88,.4)))),14.);
    float sill=pow(sat(dot(ray,normalize(vec3(-.1,-.28,-.968)))),15.);
    float brushed=.53+.74*grit;
    float fresnel=pow(roll,3.);
    vec3 reflected=sky*(.46*shaft+.94*heaven)+flame*(.45*arch+.21*sill);
    vec3 glint=mix(vec3(.63),color*1.52,bright*.65);
    vec3 result=(glint*reflected*brushed+sky*fresnel*.14)*metal;
    result+=color*face*sky*(.59+.35*lower);
    result+=color*vec3(1.,.78,.54)*(.077+.31*lower)*(.52+.48*geom.y);
    if(M>.2&&M<.26)result+=sky*(.025*face+.059*heaven)*brushed;
    return result*(.46+.54*oc)*(1.+.45*lower);
}

// Layered full-grain leather. Compressed valleys absorb more of the oil.
vec3 hideLight(vec3 base,vec3 n,vec3 v,vec2 uv,vec3 direct,float oc){
    vec2 p=uv+fract(stamp*vec2(.385,.778));
    float tint=fbm(p*29.);
    float pores=fbm(p*432.+vec2(.9,-.51)*tint);
    float fold=fbm(p*vec2(98.,51.)+.26*pores);
    float groove=1.-smoothstep(.001,.08,abs(fold-.51));
    float cut=texture(scars,p*2.7).g;
    float height=.00033*pores+.00068*fold-.00028*groove-.00036*cut;
    vec3 dx=dFdx(P),dy=dFdy(P);
    vec3 a=cross(dy,n),b=cross(n,dx);
    float det=dot(dx,a);
    vec3 slope=(dFdx(height)*a+dFdy(height)*b)*sign(det)/max(1e-10,abs(det));
    n=normalize(n-slope*min(.66,.36/max(length(slope),.0001)));
    vec3 pigment=base*vec3(1.,.91,.73)*(.46+.95*tint)*(.48+1.02*pores);
    pigment*=1.-.52*groove;
    pigment=mix(pigment,vec3(.39,.20,.068),.53*cut);
    float rough=mix(.36,.72,tint);
    vec3 oil=ggx(n,-v,key,vec3(.034),rough)*vec3(.8,1.,1.16);
    vec3 back=normalize(vec3(.81,.39,-.32));
    oil+=ggx(n,-v,back,vec3(.033),rough)*vec3(1.7,.74,.27);
    vec3 soft=vec3(.088,.063,.041)*pow(1.-sat(dot(-v,n)),3.)*pores;
    return (pigment*direct+oil+soft)*(.34+.66*oc);
}

// Image of the broken clerestory reflected in the black enamel.
vec3 clerestory(vec3 ray,float rough){
    float angle=atan(ray.x,ray.z);
    float row=cos(angle*22.);
    float sky=smoothstep(.37,.84,ray.y+.086*row);
    float pane=exp(-sq((ray.y-.36)*4.7));
    float ribs=smoothstep(-.4,.77,row);
    float delta=sin(9.*angle+2.6);
    float window=pane*mix(.19,1.,ribs)*smoothstep(.19,.57,abs(ray.x));
    vec3 keylight=vec3(.59,.806,1.)*(sky*.55+window*(.61+.28*delta));
    vec3 bounce=vec3(1.,.465,.17)*window*smoothstep(.24,.75,ray.x);
    return mix(keylight,bounce,.75*smoothstep(.22,.74,ray.x))*(1.-.65*rough);
}

// A carbonised wick and rising turbulence seen through amber hurricane glass.
vec3 hurricane(vec3 view,float facing){
    vec2 side=normalize(vec2(view.z,-view.x));
    float x=dot(U.xz,side);
    float h=U.y+.079;
    float screen=x/.064;
    float upward=h/.169;
    vec2 uv=vec2(screen,upward);
    float gouge=fbm(uv*vec2(38.,22.));
    float ripple=fbm(uv*vec2(7.,3.)+gouge*.22);
    float wick=1.-smoothstep(.005,.007,abs(x));
    float ash=wick*(1.-smoothstep(.0,.032,h));
    vec3 heat=vec3(0.);
    float streak=0.;
    for(int j=0;j<4;j++){
        float layer=float(j);
        float a=t*(1.72+.116*layer)+31.23*layer;
        vec2 drift=vec2(screen*2.4,upward*3.-a);
        float fuel=noise(drift+vec2(.3,1.41));
        float jet=fbm(drift*vec2(2.03,1.27)+.86*fuel);
        float lean=upward*(.19*sin(t*8.+layer*.6)+.45*(fuel-.5)+.22*(jet-.5));
        float curve=screen+.28*(ripple-.5)-lean-.136*(layer-1.4);
        float height=.62+.34*noise(vec2(4.3*layer,t*4.2))+.28*(jet-.5);
        float radius=.041+.266*smoothstep(-.01,.27,upward)*(1.-smoothstep(.27,height,upward));
        float gap=abs(curve)/radius+1.35*(jet-.53);
        float plume=(1.-smoothstep(.47,1.3,gap))*smoothstep(.036,.16,upward)*(1.-smoothstep(height-.23,height,upward));
        float rim=exp(-sq((gap-.82)*4.))*plume;
        heat+=plume*vec3(2.39,.682,.043)+rim*vec3(2.07,.35,.027);
        heat+=vec3(3.43,1.91,.54)*sq(plume)*smoothstep(.29,.76,jet);
        streak+=plume;
    }
    float soot=smoothstep(.63,1.07,upward+.24*ripple);
    float edge=pow(1.-facing,2.);
    vec3 glass=vec3(.097,.021,.004)*(.65+ripple+.93*streak);
    glass+=vec3(.18,.062,.007)*exp(-sq(3.31*(upward-.25)));
    glass+=heat*(.237+.049*charge())*(.52+.71*gouge)*(1.-.86*soot);
    glass*=1.-ash*.93;
    float rim=abs(screen+.59+.041*(ripple-.5));
    glass+=vec3(.84,.71,.46)*(.76*exp(-sq(rim*46.))+.11*edge)*(.38+.65*gouge);
    glass+=vec3(.61,.26,.048)*exp(-sq((abs(screen)-.82)*28.))*(.47+gouge);
    return glass*(.87+.34*charge())*(1.-.63*soot);
}

void main(){
    vec3 r=P-eye*vec3(1,mirror,1);
    float d=length(r);
    vec3 v=r/d;
    if(M>3.9){
        frag=vec4(C*exp(-4.3*U.x*U.x)*sin(3.14159*U.y),1);return;
    }
    if(M>3.35){
        float facing=abs(dot(normalize(N),v));
        frag=vec4(air(P,hurricane(v,facing)*(.884+.019*C.r),v,d),1.);return;
    }
    if(M>3.1){
        float facing=abs(dot(normalize(N),v));
        // The pack's convex red glass has a smaller incandescent centre.
        if(abs(C.r-2.57)<.001 || C.g>.31){
            vec2 disk=U.xy/.014;
            float radius=dot(disk,disk);
            float light=exp(-6.3*radius);
            vec3 ruby=vec3(.098,.0019,.001)+vec3(3.21,.185,.049)*light;
            ruby+=vec3(.68,.35,.093)*exp(-sq((sqrt(radius)-.66)*21.))*.19;
            ruby+=vec3(1.,.51,.19)*exp(-22.*radius);
            if(C.g>.31)ruby=vec3(2.4,1.66,1.042);
            frag=vec4(air(P,ruby,v,d),1.);
            return;
        }
        float lensCore=smoothstep(1.37,4.62,C.r);
        float inset=smoothstep(.1,.77,lensCore);
        float catchlight=exp(-sq((abs(U.x)-.048)*187.)-sq((U.y+.004)*491.));
        vec3 lens=mix(C*vec3(.048,.21,.23),vec3(2.42,.046,.014),inset*lensCore);
        lens+=vec3(.89,.247,.083)*pow(lensCore,12.);
        lens+=vec3(.93,.56,.31)*catchlight*inset;
        frag=vec4(air(P,lens*(.78+.22*facing),v,d),1.);return;
    }
    if(M>2.91 && P.z<0. && abs(P.x)>3.56){
        float choirFire=fbm(P.xy*.83-vec2(.14,.66)*t+.19*P.z);
        float lead=fbm((P.xy+.17*P.z)*vec2(4.,7.)-vec2(.11,1.88)*t);
        float soot=smoothstep(.423,.741,choirFire+.34*(lead-.37)+.15*noise(P.xy*6.6));
        vec3 heat=C*vec3(1.,.627,.457)*(.023+1.16*soot*soot*soot);
        heat+=vec3(.336,.057,.006)*smoothstep(.31,.67,lead)*soot;
        frag=vec4(air(P,heat,v,d),1.);return;
    }
    if(M>2.91){
        frag=vec4(air(P,C*(.91+.084*sin(17.*t+P.z)),v,d),1);return;
    }
    vec3 n=normalize(N);
    if(dot(n,v)>0.)n=-n;
    vec3 geom=n;
    float edge=pow(1.-sat(dot(n,-v)),3.);
    vec3 refl=reflect(v,n);
    if(M>=1.50&&M<1.9){
        frag=vec4(air(P,complexion(n,v,visibility(P,n)),v,d),1.);return;
    }
    if(abs(M-2.)<.03){
        frag=vec4(air(P,ocular(refl,dot(n,-v)),v,d),1.);return;
    }
    vec3 color=C;
    bool wool=M>.96&&M<1.6;
    bool fabric=M>1.09&&M<1.4;
    bool masonry=stamp<.5&&!fabric&&(abs(P.x)>3.56||P.z>29.||(P.z< -20.&&shot!=0.));
    bool hide=abs(M-.72)<.005;
    float spec=.12;
    vec2 st=U.xy+U.z*vec2(.294,.783);
    float grit=hash(st*904.);
    float relic=0.;
    if(masonry){
        vec2 st=(P.xy+P.z*vec2(.63,.281))*vec2(1.7,.45);
        float cut=fbm(st*6.41);
        float seam=abs(fract(st.y*2.)-.5);
        float rock=noise(st*32.);
        color*=mix(.53,1.7,cut)*(.79+.42*rock);
        color*=.44+.56*smoothstep(.0,.02,seam);
        n=normalize(n+vec3(rock-.5,.2*grit-.1,hash(st*62.)-.5)*.51);
        relic=smoothstep(.08,.27,C.r-C.b);
        spec=.13+.33*relic;
    }else if(M>1.09&&M<1.4){
        textile(color,n,spec);
    }else if(hide){
        spec=.028;
    }else if(wool){
        float mark=fbm(st*21.);
        float thread=hash(st*671.);
        n=normalize(n+vec3(thread-.5,grit-.5,mark-.5)*.27);
        color*=(.55+.87*mark)*(.29+1.29*thread);
        spec=.011;
    }else{
        finish(color,n,spec);
    }
    float oc=masonry?1.:visibility(P,geom);
    vec3 rim=normalize(vec3(.84,.37,-.59));
    vec3 sun=normalize(hub-P);
    vec3 cool=vec3(.681,.942,1.091);
    vec3 warm=vec3(1.65,.603,.162)*(.91+.096*sin(4.5*t));
    float gilt=smoothstep(.067,.32,C.r-C.b)*smoothstep(.063,.121,C.g);
    float steel=.68*smoothstep(.18,.85,spec);
    vec3 f0=mix(vec3(wool?.004:.027),color,max(gilt*.75,steel));
    float rough=mix(.669,.238,smoothstep(.0,.87,spec));
    float sky=sat(.58+.48*n.y);
    vec3 ambient=mix(vec3(.096,.081,.061),vec3(.22,.291,.321),sky);
    vec3 irradiance=ambient+cool*sat(dot(n,key))*oc+warm*sat(dot(n,rim));
    irradiance+=solar*(.11+rise()*.942)*max(0.,dot(n,sun));
    irradiance+=fire(P,n);
    if(hide){
        frag=vec4(air(P,hideLight(color,n,v,st,irradiance,oc),v,d),1.);
        return;
    }
    if(fabric){
        frag=vec4(air(P,fabricLight(color,n,geom,v,irradiance,oc),v,d),1.);
        return;
    }
    vec3 lit=color*irradiance;
    vec3 bank=fireline(P,n,v);
    lit+=bank*(masonry?.27:(.137+.73*spec))*mix(vec3(.43),vec3(1.),smoothstep(.032,.19,C.r));
    lit+=ggx(n,-v,key,f0,rough)*cool*oc;
    lit+=ggx(n,-v,rim,f0,rough)*warm*.72;
    lit+=ggx(n,-v,sun,f0,rough)*solar*(.12+rise()*1.36)*(wool?.21:1.);
    vec3 r2=reflect(v,n);
    if(masonry){
        float zone=exp(-.016*sq(length(P-hub)));
        float y=clamp(1.-P.y*.146,0.,1.);
        float crumbling=fbm((P.xy+P.z*vec2(.328,.84))*vec2(3.1,2.4));
        float joint=noise((P.xy+P.z*vec2(.17,.53))*vec2(8.9,11.3));
        float coal=smoothstep(.32,.68,.59*crumbling+.41*joint);
        lit*=.24+.51*coal;
        lit+=fireline(P,geom,v)*vec3(.27,.13,.06)*coal;
        lit+=zone*(.065+.368*rise())*relic*(vec3(.66,.283,.044)+.8*color);
        lit+=vec3(.94,.23,.033)*y*y*color*1.78;
        lit*=.24+noise(P.xz*.44+P.y*.17);
        float burn=.49+.51*sin(P.z*1.35+P.x*.41);
        lit+=flame*(.055+.176*noise(st*4.))*exp(-abs(P.y-3.54)*.59)*burn*coal;
        if(P.z>32.&&abs(P.x)<10.3)lit+=solar*rise()*zone*(.037+.29*relic);
    }else{
        float highlight=pow(sat(dot(r2,normalize(vec3(-.61,.46,.91)))),12.);
        float right=pow(sat(dot(r2,rim)),18.);
        float thin=pow(sat(dot(n,normalize(vec3(.78,.32,-.32)))),4.);
        float facing=pow(sat(dot(n,normalize(vec3(-.83,.41,.61)))),3.);
        vec3 polish=vec3(.61,.838,.978)*(facing*.08+highlight*.57+.32*edge)*(.17+.84*spec);
        polish+=warm*(right*.44*spec+thin*.1+edge*.29*sat(geom.x));
        if(wool)polish=(.106+.71*grit)*edge*(cool*(.021+.058*sky)+warm*.035);
        if(!wool){
            float glint=pow(sat(dot(normalize(vec3(.794,.147,.36)),r2)),17.);
            float mottling=fbm(st*44.);
            lit*=.584+.57*mottling;
            lit+=vec3(.74,.97,1.)*pow(sat(dot(r2,normalize(vec3(-.64,.81,-.647)))),9.)*spec*.36;
            lit+=vec3(1.,.387,.084)*glint*(.112+.6*spec)*(.16+.96*grit);
        }
        if(shot==2.||shot==4.)lit*=mix(vec3(.463,.689,.84),vec3(.754,.821,.87),sky);
        float strip=pow(sat(dot(geom,normalize(vec3(.724,.11,-.62)))),5.);
        float sparkle=smoothstep(.441,.76,spec);
        lit+=warm*(wool?.037:.173+.49*sparkle)*strip*(.14+.53*grit);
        lit+=vec3(.7,.86,1.)*pow(sat(dot(r2,normalize(vec3(-.72,.44,.071)))),16.)*(.084+spec*.36);
        lit+=polish*(.42+.79*grit)*(.39+.61*oc);
        lit*=.46+.54*oc;
        if(shot==0.){
            float lev=pow(sat(dot(n,normalize(vec3(.91,.18,.29)))),2.);
            lit+=vec3(.378,.167,.041)*lev*(.078+spec)*(.21+.79*grit);
            float frost=pow(sat(dot(r2,normalize(vec3(-.84,.49,-.77)))),12.);
            lit+=vec3(.151,.238,.29)*frost*(.33+.94*spec);
        }
        lit+=solar*edge*rise()*(.047+.071*grit);
        lit*=.72+.28*smoothstep(.0,.64,P.y);
        if(!wool){
            float copper=smoothstep(.052,.228,C.r-C.b)*smoothstep(.036,.16,C.g);
            vec3 tint=mix(vec3(.84,.9,.98),vec3(1.18,.789,.351),copper);
            float polishMask=smoothstep(.033,.18,C.r+C.b);
            vec3 reflected=clerestory(reflect(v,normalize(mix(geom,n,.71))),rough);
            vec3 foil=armourLight(n,geom,v,color,oc,grit,spec);
            float fresnel=pow(1.-sat(dot(-v,geom)),3.);
            vec3 window=reflected*(.072+.46*spec+.19*copper+.16*fresnel);
            vec3 light=normalize(source-P);
            float falloff=.022/(.043+dot(source-P,source-P));
            vec3 amber=ggx(n,-v,light,f0,rough)*vec3(1.,.4,.071)*falloff;
            lit*=mix(.654,.377,copper);
            lit+=tint*(foil*.79+window*(.26+.74*oc)+amber)*(.19+.81*polishMask);
            lit+=tint*ggx(n,-v,key,vec3(.183),.258)*copper*oc*.91;
            float silverMask=smoothstep(.22,.37,min(C.g,C.b));
            vec3 softbox=normalize(vec3(.39,.65,.82));
            float strip=pow(sat(dot(normalize(mix(r2,geom,.28)),softbox)),11.);
            float returnLight=pow(sat(dot(geom,vec3(.617,.143,.773))),3.);
            vec3 blaze=vec3(1.05,.81,.58)*(.076*returnLight+.65*strip);
            lit+=blaze*(silverMask*.67+.38*copper+.081*polishMask)*(.4+.61*grit);
            lit+=vec3(.076,.097,.116)*silverMask*sat(dot(n,softbox))*(.4+.6*oc);
            float rainSheen=smoothstep(.46,.79,fbm(st*96.))*smoothstep(.15,.83,geom.y);
            lit+=vec3(.181,.216,.268)*rainSheen*(.44+spec)*oc*polishMask;
            vec3 overcast=normalize(vec3(-.57,.81,-.14));
            float lip=pow(sat(dot(normalize(mix(r2,geom,.35)),overcast)),17.);
            float breakage=fbm(st*vec2(194.,123.)+stamp*.53);
            vec3 cold=vec3(.67,.819,1.02);
            float wetEdge=sat(dot(geom,overcast));
            lit+=cold*(.19+.57*oc)*(.84*lip+.21*fresnel*wetEdge)*polishMask*(.26+breakage);
            lit+=bank*polishMask*(.21+.47*breakage);
            float heatBloom=pow(sat(dot(-v,geom)),1.6);
            lit+=color*vec3(.143,.126,.112)*(.34+.68*heatBloom);
            if(shot==4.||shot==2.)lit+=solar*rise()*fresnel*(.14+.26*spec)*polishMask;
        }
    }
    frag=vec4(air(P,lit,v,d),1.);
}
