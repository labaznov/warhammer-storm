// Draw the fire banks from the farthest visible pocket to the nearest.
// Quadrature stays attached to each source as the camera crosses a row.
vec3 pyre(vec3 col,vec3 ray,float z,vec3 origin,float seed){
    vec3 delta=origin-eye;
    vec3 metric=ray*vec3(.69,.31,.78);
    vec3 dir=delta*vec3(.69,.31,.78);
    float norm=dot(metric,metric);
    float centre=dot(dir,metric)/norm;
    float d2=dot(dir-metric*centre,dir-metric*centre);
    if(d2>=1.||centre<0.)return col;
    float breadth=sqrt((1.-d2)/norm);
    float front=max(0.,centre-breadth);
    float rear=min(z,centre+breadth);
    if(rear<=front)return col;
    float stride=(rear-front)/16.;
    float path=stride*length(ray);
    float capacity=.66+.52*seed;
    float phase=t*(1.9+.67*seed)+seed*31.7;
    for(int k=0;k<16;k++){
        vec3 p=eye+ray*(rear-(.5+float(k))*stride);
        float h=p.y;
        if(h<.013||h>3.32)continue;
        float y=h/capacity;
        vec2 base=p.xz-origin.xz;
        base.x-=.207*h;
        vec3 field=vec3(base.x,y,base.y);
        vec3 a=(field-vec3(.16*t,phase,.13*t))*vec3(.026,.015,.029)+seed;
        float roll=textureLod(vapor,a,0.).x;
        float rotor=textureLod(vapor,a*2.15+.022*roll,0.).x;
        base+=vec2(roll-.5,rotor-.5)*(.14+.46*y);
        float edge=length(base*vec2(.85,1.));
        if(edge>1.16)continue;
        vec3 curl=vec3(base.x,y-phase*1.27,base.y)*vec3(.077,.033,.062);
        float cone=textureLod(vapor,curl+.037*rotor,0.).x;
        float lick=textureLod(vapor,curl*2.46+.039*cone-.017*roll,0.).x;
        float flake=textureLod(vapor,4.25*curl+.028*lick,0.).x;
        // Fixed hot material at the base feeds hot gas rising at different speeds.
        float fuel=noise((base+.22)*3.1+seed*79.);
        float tongue=.46*cone+.31*rotor+.23*roll;
        float shear=(lick-.5)*.42+(flake-.5)*.29;
        float theta=tongue+shear+.34*fuel-.53*edge-.198*y+.11*(flake-.5);
        float mass=1.-smoothstep(.76,1.14,edge);
        float mantle=smoothstep(.327,.52,theta)*mass;
        float sheet=exp(-sq((theta-.451)*17.))*mass;
        float core=smoothstep(.521,.792,theta)*mass;
        float coal=(1.-smoothstep(.06,.29,h))*smoothstep(.45,.81,fuel+.18*flake);
        float apron=smoothstep(.015,.13,h)*(1.-smoothstep(2.31,3.27,y));
        vec3 emit=vec3(3.61,.408,.021)*(mantle+.72*sheet);
        emit+=vec3(12.1,4.73,.694)*core+vec3(8.,7.1,4.48)*core*core*core;
        emit+=vec3(3.64,.32,.021)*coal;
        float gas=mass*smoothstep(.42,.82,roll+.19*rotor)*smoothstep(.42,1.82,y);
        vec3 smoke=vec3(.012,.017,.024)+vec3(.12,.059,.028)*mantle;
        float opacity=1.-exp(-path*gas*1.84);
        col=mix(col,smoke,opacity)+emit*(path*apron*(.61+seed));
    }
    return col;
}
vec3 braziers(vec3 col,vec3 ray,float z){
    float side=sign(ray.x);
    float heading=sign(ray.z);
    if(abs(ray.z)<.061||abs(ray.x)<.009)return col;
    float home=.15-3.*side;
    float index=floor((eye.z-home)/7.1+.5);
    float last=min(z,50.);
    for(int j=7;j>=0;j--){
        float row=home+7.1*(index+heading*float(j));
        float distance=(row-eye.z)/ray.z;
        if(distance<.45||distance>last+2.)continue;
        vec3 crosswalk=eye+ray*distance;
        if(abs(crosswalk.x-5.49*side)>2.79||crosswalk.y>4.32)continue;
        float seed=fract(.37*row+.173*side);
        col=pyre(col,ray,z,vec3(5.49*side,1.12,row),seed);
    }
    return col;
}
