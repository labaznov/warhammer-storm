// Radial badge with a split spray of threadwork and a narrow sewn border.
float embroidery(vec2 uv,float wear){
    vec2 p=(uv-vec2(.216,.484))*vec2(2.07,1.);
    float r=length(p);
    float a=atan(p.x,p.y);
    float ray=pow(max(0.,cos(8.*a)),8.);
    float star=1.-smoothstep(.043,.056,r-.214*ray);
    float ring=1.-smoothstep(.005,.013,abs(r-.126));
    float wreath=1.-smoothstep(.005,.015,abs(r-.312));
    float leaf=fract(abs(a)*5.1)-.5;
    float blades=1.-smoothstep(.004,.016,abs(abs(r-.312)-.026-.045*leaf));
    float arc=step(.24,abs(a))*step(abs(a),2.88);
    float braid=1.-smoothstep(.003,.011,abs(min(uv.x,min(uv.y,1.-uv.y))-.033));
    return max(braid,max(max(star,ring),arc*max(wreath,blades)))*smoothstep(.264,.614,wear);
}

// Only the leader's hood, neck wrap and shoulder share this short, worn nap.
bool worsted(){
    return stamp==1.&&(abs(M-1.1)<.001||abs(M-1.115)<.001);
}

void twill(inout vec3 color,inout vec3 n){
    bool shoulder=M>1.109;
    vec2 uv=U.xy;
    vec2 p=uv*(shoulder?vec2(.53,.373):vec2(.84,.421));
    vec2 bias=mat2(.96,.28,-.28,.96)*p;
    float soak=noise(bias*vec2(18.,7.));
    float worn=noise(bias*vec2(71.,36.)+.6*soak);
    bias+=.0013*vec2(worn,soak);

    // Filter the two yarn directions independently as the cloth turns away.
    vec2 warp=bias*vec2(894.,126.);
    vec2 weft=bias*vec2(173.,692.);
    float a=(noise(warp)-.5)*(1.-smoothstep(.31,.94,length(fwidth(warp))));
    float b=(noise(weft)-.5)*(1.-smoothstep(.31,.94,length(fwidth(weft))));
    float slub=(noise(bias*vec2(317.,55.))-.5)*(1.-smoothstep(.001,.004,length(fwidth(p))));
    float twist=noise(bias*vec2(629.,402.)+vec2(.54*worn,slub));
    float yarn=fbm(bias*vec2(318.,282.)+.45*twist);
    float ridge=fbm(bias*vec2(44.,72.)+.41*worn);
    float height=.00031*a+.00028*b+.00037*slub+.00055*worn+.00062*twist+.0015*ridge+.00051*yarn;
    vec3 dx=dFdx(P),dy=dFdy(P);
    vec3 s=cross(dy,n),r=cross(n,dx);
    float det=dot(dx,s);
    vec3 slope=(dFdx(height)*s+dFdy(height)*r)*sign(det)/max(1e-10,abs(det));
    n=normalize(n-slope*min(1.,.37/max(.0001,length(slope))));

    // Exposed fibres absorb water along a broken bias. Preserve the lining.
    float distanceToEdge=shoulder?1.-uv.y:uv.y;
    float raw=1.-smoothstep(.0,.009+.019*worn,distanceToEdge);
    float dye=.93+.32*a+.21*b+.26*slub+.14*(worn-.5)-.16*soak;
    float strand=.32*twist+.36*yarn+.17*ridge+.15*(.5+slub);
    float nap=smoothstep(.35,.76,strand);
    float exposed=smoothstep(.58,.814,.78*strand+.22*ridge);
    float dry=smoothstep(.292,.729,ridge);
    color*=mix(vec3(.58,.8,.69),vec3(1.13,1.78,1.43),dry)*dye;
    color*=mix(.71,1.25,nap)*(1.-raw*(.38-.24*a));
    color*=vec3(1.,1.,1.)+exposed*vec3(.78,2.59,2.29)*(.52+.61*raw);
}

void textile(inout vec3 color,inout vec3 n,inout float spec){
    if(worsted()){
        twill(color,n);
        spec=0.;
        return;
    }
    vec2 uv=U.xy;
    bool flag=M>1.25;
    bool collar=M<1.125;
    bool stole=M>1.109&&M<1.125;
    vec2 scale=collar?(stole?vec2(.53,.373):vec2(.84,.421)):
               (flag?vec2(1.92,.88):vec2(1.37,1.48));
    bool loose=M>1.125&&M<1.17;
    // The cloth chart remains fixed as shadow and interreflection change.
    vec2 p=uv*scale+fract(vec2(.781,.39)*stamp)+vec2(C.g,C.b)*3.1;
    float pixel=length(fwidth(p));
    float dirt=fbm(p*8.6);
    float slub=fbm(spin*p*vec2(131.,97.)+.47*dirt);
    p+=.004*vec2(slub,dirt);
    vec2 bias=vec2(.33,-.94);
    float weft=fbm(vec2(p.x*113.,dot(p,bias)*16.)+.63*slub);
    float strand=fbm((spin*p)*vec2(21.,274.)+.7*weft);
    float pooling=fbm(p*vec2(7.7,3.8)+.33*weft);
    float valley=smoothstep(.57,.799,.51*pooling+.31*weft+.18*strand);
    float felt=fbm(p*vec2(29.,41.)+.59*dirt);
    float nap=mix(.5,noise(p*vec2(187.,94.)+.84*felt),1.-smoothstep(.002,.009,pixel));
    float grain=mix(.5,noise(p*vec2(1127.,763.)+nap),1.-smoothstep(.00037,.0014,pixel));
    float decay=.39*dirt+.32*felt+.18*nap+.11*grain;

    // Warp and weft lose contrast separately as a fold turns away.
    vec2 thread=p*vec2(593.,519.)+.37*felt;
    vec2 mask=1.-smoothstep(vec2(.17),vec2(.48),fwidth(thread));
    vec2 yarn=sin(6.283185*thread+vec2(.6,-.7)*nap)*mask;
    float weave=yarn.x*yarn.y;

    // A crooked darn with short cross stitches over a dark break in the pile.
    vec2 patchwork=(uv-(collar?vec2(.148,.59):vec2(.32,.54)))*scale;
    float line=patchwork.x+.41*patchwork.y+.009*(felt-.5);
    float span=(1.-smoothstep(.056,.079,abs(patchwork.y)))*(1.-smoothstep(.001,.006,pixel));
    if(flag||loose)span=0.;
    float splitLine=span*(1.-smoothstep(.0007,.0038,abs(line)));
    float needle=abs(fract(108.*(patchwork.y-.29*line)+.39*nap)-.5);
    float repair=span*(1.-smoothstep(.08,.27,needle))*(1.-smoothstep(.004,.008,abs(line)));

    // Resolve the relief in the tangent plane before any torn pixels are discarded.
    float height=.00104*felt+.00037*slub+.0007*weft+.00038*strand-.00083*valley+.00056*nap+.00019*grain+.000041*weave+.00073*repair-.00058*splitLine;
    vec3 dx=dFdx(P),dy=dFdy(P);
    vec3 s=cross(dy,n),b=cross(n,dx);
    float det=dot(dx,s);
    vec3 slope=(dFdx(height)*s+dFdy(height)*b)*sign(det)/max(1e-10,abs(det));
    float slopeScale=mix(.94,.39,smoothstep(.002,.021,pixel));
    n=normalize(n-slope*min(slopeScale,.38/max(.0001,length(slope))));
    float edge=0.;
    if(M>1.17){
        // The shedding follows the warp. Broad rents open into fine fibres.
        vec2 st=flag?uv.yx:uv;
        float side=min(st.x,1.-st.x);
        float streak=fbm(st*vec2(23.,3.)+.31*dirt);
        float split=fbm(st*vec2(93.,7.)+.18*felt);
        float fringe=.56*streak+.31*split+.13*felt;
        float breach=flag?.242*(1.-smoothstep(.16,.71,noise(st.xx*5.2))):.009;
        float friction=fbm(st*vec2(12.,2.8)+.57*dirt);
        float rent=smoothstep(.514,.755,friction+.17*(split-.52));
        float charred=smoothstep(.24,.91,st.y);
        float threshold=.51+1.09*fringe-breach-(flag?.228:.125)*rent;
        if(flag){
            float taper=smoothstep(.17,.95,st.y);
            float chop=fbm(st*vec2(24.,5.)+vec2(.59*streak,.074*friction));
            threshold-=.156*taper*smoothstep(.44,.67,chop);
            side-=(.02+.136*taper)*smoothstep(.42,.76,friction+.17*split)*taper;
        }
        float hole=fbm(st*vec2(44.,15.)+.29*split);
        float scorch=smoothstep(.26,.87,st.y)+.39*(1.-smoothstep(.0,.069,side));
        float rim=(.004+.047*scorch)*smoothstep(.46,.79,split);
        float cord=1.-smoothstep(.0008,.0044,abs(side-.028));
        float puncture=fbm(st*vec2(20.,8.)+.42*split);
        float gate=mix(hole,puncture,.37)-.29*scorch-.05*smoothstep(.42,.64,streak)-charred*(flag?.146:.083)*rent;
        float margin=min(min(threshold-st.y,side-rim+.005*cord),.28*gate);
        if(margin<0.)discard;
        edge=1.-smoothstep(.0,.016,margin);
    }
    if(collar){
        float fringe=uv.y+.047*(.53-felt)+.019*(.54-noise(p*vec2(281.,42.)));
        if(fringe+.079*smoothstep(.45,.81,dirt)>.999)discard;
        edge=smoothstep(.921,1.,fringe);
    }
    float selvedge=flag?min(uv.y,1.-uv.y):min(uv.x,1.-uv.x);
    float selvage=1.-smoothstep(.0009,.0038,abs(selvedge-.022-.0031*weft));
    float seam=selvage*(.13+.47*smoothstep(.27,.58,slub));
    float stitch=flag?embroidery(uv,decay):0.;
    float mud=flag||collar?0.:smoothstep(.52,.98,uv.y)*smoothstep(.32,.67,1.-dirt+.34*(felt-.5));
    float lint=smoothstep(.54,.79,.43*felt+.24*nap+.33*grain);
    float fuzz=loose?.39+.32*nap:edge;
    color*=mix(.48,1.08,smoothstep(.23,.71,decay))*(.76+.48*grain+.15*weave);
    float cell=smoothstep(.214,.781,.59*strand+.41*weft);
    color*=mix(.62,1.21,cell)*(1.-.54*valley);
    float rag=smoothstep(.47,.814,.46*strand+.24*weft+.30*nap);
    color+=vec3(.039,.019,.016)*rag;
    if(collar)color*=mix(.77,1.24,smoothstep(.39,.66,strand));
    color*=mix(vec3(.86,.64,.65),vec3(1.,1.02,1.07),pooling);
    color*=1.-.49*splitLine;
    color+=vec3(.116,.046,.026)*seam*(collar?.11:.75);
    color+=vec3(.061,.031,.023)*edge*cell;
    color+=vec3(.033,.014,.011)*(lint+.67*fuzz)*(.48+.84*grain);
    color=mix(color,vec3(.092,.047,.029),repair*.71);
    color=mix(color,vec3(.025,.014,.008)*(.53+felt),mud*.82);
    color=mix(color,vec3(.391,.196,.059)*(.48+nap),stitch*.87);
    // Coloured lint, visible in the skylight over the shoulder, follows
    // the weave rather than screen space as the garment turns.
    float fleck=smoothstep(.50,.723,noise(p*vec2(198.,333.)+.35*nap));
    float abrasion=smoothstep(.42,.76,.53*felt+.47*nap)*(.28+.7*fleck);
    color+=vec3(.081,.046,.037)*abrasion*(collar?1.15:.72);
    spec=0.;
}

// Broad scattering through the dyed pile. No white reflection along a fold.
vec3 fabricLight(vec3 color,vec3 n,vec3 geom,vec3 v,vec3 direct,float oc){
    float grazing=1.-sat(dot(geom,-v));
    float fuzz=grazing*grazing*(.08+.11*sat(.5+.5*n.y));
    float light=dot(direct,vec3(.28,.61,.11));
    vec3 diffuse=mix(direct,vec3(light),.27);
    if(worsted()){
        // Keep the fold shadows and soften the highest incident intensities.
        float facing=sat(dot(n,normalize(vec3(-.72,.62,-.51))));
        vec3 sky=vec3(.17,.22,.28)*(.56+.44*geom.y);
        vec3 lampGlow=vec3(.38,.112,.046)*sat(dot(n,normalize(source-P)))/(1.+8.*dot(source-P,source-P));
        vec3 scatter=diffuse/(1.+.092*light)+sky+lampGlow;
        vec3 key=normalize(vec3(-.72,.83,.49));
        float crown=sat(dot(n,key));
        float thread=smoothstep(.33,.86,noise(U.xy*vec2(318.,183.)));
        float glancing=smoothstep(.22,.96,grazing)*(.14+.86*crown);
        scatter+=vec3(.67,1.21,1.57)*facing*(.37+.49*grazing);
        scatter+=vec3(.88,1.69,1.85)*crown*(.21+.53*thread);
        scatter+=vec3(.66,1.73,2.14)*glancing*(.36+1.23*thread);
        scatter+=vec3(.84,1.93,2.3)*grazing*grazing*(.5+thread)*sat(.58+.42*geom.y);
        return color*scatter*(.42+.58*oc);
    }
    vec3 bounce=vec3(.057,.041,.039)*(.64+.36*geom.y);
    vec3 fibres=vec3(.63,.48,.42)*grazing*grazing*grazing*smoothstep(.0,.81,n.y);
    float nap=smoothstep(.13,.96,dot(n,normalize(vec3(-.72,.37,-.43))));
    float lamp=sat(dot(n,normalize(source-P)));
    vec3 pile=mix(vec3(.81,.72,.69),vec3(1.45,1.29,1.24),nap);
    vec3 rim=vec3(1.07,1.51,1.83)*nap*(.46+.99*grazing);
    vec3 scattering=(bounce+diffuse*(.91+fuzz)+fibres)*pile;
    scattering+=vec3(.53,.129,.054)*lamp/(1.+8.*dot(source-P,source-P));
    float wrap=M<1.17?1.054:.949;
    vec3 warp=normalize(vec3(-.72,.62,-.51));
    float upstream=sat(dot(warp,n));
    float sheen=smoothstep(.41,.78,fbm(U.xy*vec2(277.,171.)));
    float ridge=grazing*grazing*upstream;
    float backing=smoothstep(.39,.91,dot(-n,normalize(hub-P)));
    scattering+=vec3(1.22,1.69,2.38)*ridge*(.28+1.36*sheen);
    scattering+=vec3(1.24,.49,.185)*backing*(.09+.48*rise())*(.28+.47*grazing);
    scattering+=fireline(P,geom,v)*vec3(.62,.44,.33);
    if(M>1.17){
        float band=smoothstep(.48,.86,fbm(U.xy*vec2(36.,11.)));
        scattering*=mix(.79,1.07,band);
    }
    float skyFill=sat(.64+.36*geom.y);
    float loft=smoothstep(.1,.76,fbm(U.xy*vec2(161.,93.)));
    float halo=smoothstep(.59,.989,grazing);
    vec3 fill=vec3(.167,.18,.212)*skyFill;
    vec3 fibre=vec3(.46,.79,1.05)*halo*(.32+loft);
    if(M>1.17)fill+=vec3(.116,.055,.041)*(.51+loft);
    float backscatter=sat(dot(n,normalize(vec3(-.72,.61,.387))));
    float beading=smoothstep(.62,.85,noise(U.xy*vec2(423.,516.))*.61+loft*.39);
    float filterWidth=length(fwidth(U.xy));
    float pinLight=beading*(1.-smoothstep(.0012,.0058,filterWidth));
    fibre+=vec3(1.46,2.38,3.43)*pinLight*(.079+grazing+.69*backscatter)*(.29+.71*oc);
    fibre+=vec3(.65,1.06,1.45)*upstream*backscatter*loft;
    if(M>1.17)fibre+=vec3(.48,.239,.088)*rise()*upstream*(.23+grazing);
    return color*((scattering+rim*.84)*(.37+.63*oc)*wrap+fill+fibre);
}
