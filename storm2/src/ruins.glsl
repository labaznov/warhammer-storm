// Integrate a narrow slab along each roof from the rear towards the camera.
// The two lower wings recede by slope metres for each metre from the gate.
vec3 terrace(vec3 col,vec3 ray,float z,float wall,float slope,float level,float fall){
    bool choir=wall<0.;
    float side=sign(eye.x*ray.z+(wall-eye.z)*ray.x);
    float rate=ray.z-side*slope*ray.x;
    if(abs(rate)<.12)return col;
    float center=(wall+side*slope*eye.x-eye.z)/rate;
    if(center<0.)return col;
    vec3 roof=eye+ray*center;
    if(choir&&abs(abs(roof.x)-5.6)>5.)return col;
    float height=roof.y-level+fall*abs(roof.x);
    if(height< -2.||height>12.||abs(roof.x)>30.)return col;
    float radius=(1.34+.17*clamp(height,0.,8.))/abs(rate);
    float start=center-radius;
    float end=min(z,center+radius);
    if(end<=start)return col;
    float stride=(end-start)/9.;
    float path=stride*length(ray);
    for(int i=0;i<9;i++){
        float d=end-stride*(float(i)+.5);
        vec3 p=eye+ray*d;
        float h=p.y-level+fall*abs(p.x);
        float y=max(h,0.);
        float draft=noise(vec2(1.44*p.x+.423*y,wall+t*.56));
        float wind=y*(.188+.16*sin(.91*t+.28*p.x-.72*y)+.24*(draft-.5));
        float x=p.x-wind;
        float lane=abs(x);
        float mask=choir
            ? 1.-smoothstep(1.05,1.63,abs(x-(wall< -27.?5.32:-5.85)))
            : slope>0.
            ? smoothstep(2.16,2.77,lane)*(1.-smoothstep(20.8,22.,lane))
            : smoothstep(7.,8.,lane)*(1.-smoothstep(18.14,19.,lane))*smoothstep(1.7,2.64,abs(lane-11.63));
        mask*=smoothstep(-.64,.02,h)*(1.-smoothstep(5.,9.,y));
        if(mask<=0.)continue;

        // Pockets of fuel stay on the parapet as the turbulent air rises.
        float fuel=smoothstep(.25,.79,noise(vec2(1.63*x,wall)));
        vec3 a=p-vec3(wind,1.84*t,.17*t);
        float roll=textureLod(vapor,a*.013,0.).x;
        float eddy=textureLod(vapor,a*.037+.014*roll,0.).x;
        float curl=textureLod(vapor,a*vec3(.103,.047,.041)+.022*eddy,0.).x;
        float fleck=textureLod(vapor,a*vec3(.203,.079,.054)-.011*curl,0.).x;
        float n=.46*roll+.29*eddy+.17*curl+.08*fleck;
        float offset=abs(p.z-wall-slope*lane+.68*(eddy-.5)+.51*y*(roll-.5));
        float cloud=1.-smoothstep(.24,1.3+.16*y,offset);
        float convection=textureLod(vapor,vec3(x*.684,y*.342-t*.493,p.z*.39)+.086*fleck,0.).x;
        float tearing=textureLod(vapor,vec3(x*.312,y*.161-t*.31,p.z*.21)+.051*curl,0.).x;
        float reservoir=noise(vec2(x*.47+.19,wall-1.6));
        float density=mask*cloud*(.43+.83*fuel+.45*reservoir)*exp(-.16*y)*smoothstep(.36,.63,n);
        float leeward=smoothstep(.26,.86,reservoir);
        float oxygen=noise(vec2(1.71*x+.147*y,wall+21.));
        float downdraft=textureLod(vapor,a*vec3(.041,.032,.053)+.041*eddy,0.).x;
        float filament=textureLod(vapor,a*vec3(.406,.163,.224)+.053*curl+.049*fleck,0.).x;
        float heat=n+.18*fuel+.44*(curl-.42)+.27*(fleck-.5)+.28*(oxygen-.48)
                   +.263*(filament-.5)-.44*offset-.293*y/(.36+.84*fuel+.47*leeward)-.29*(downdraft-.53)
                   +.28*(tearing-.5)+.158*(convection-.5);
        float burn=smoothstep(.357,.603,heat)*smoothstep(-.23,.14,h);
        burn*=.64+.43*smoothstep(.12,.77,oxygen+.29*leeward);
        float core=smoothstep(.548,.772,heat)*(.67+.48*leeward);
        float sleeve=exp(-sq((heat-.44)*16.));
        float rim=sat(roll-textureLod(vapor,a*.013+key*.008,0.).x);
        vec3 smoke=mix(vec3(.011,.016,.024),vec3(.29,.357,.423),rim*(1.-.74*eddy));
        smoke+=flame*(.061+.21*fuel+.73*burn)*exp(-.91*y);
        col=mix(col,smoke,1.-exp(-density*path));
        vec3 light=vec3(6.91,.73,.021)*(burn*burn+.29*sleeve)+vec3(7.4,4.71,1.23)*core*core;
        col+=path*mask*cloud*(light*(.18+1.62*fuel)*(.13+.84*tearing)+flame*fuel*.19*exp(-1.42*y));
    }
    return col;
}

vec3 ruins(vec3 col,vec3 ray,float z,float seed){
    if(ray.z<0.){
        if(eye.z+z*ray.z> -24.)return col;
        col=terrace(col,ray,z,-27.62,0.,6.86,0.);
        return terrace(col,ray,z,-25.84,0.,5.11,0.);
    }
    if(eye.z+z*ray.z<35.)return col;
    col=terrace(col,ray,z,55.7,0.,14.5,0.);
    return terrace(col,ray,z,36.95,.54,8.,.18);
}
