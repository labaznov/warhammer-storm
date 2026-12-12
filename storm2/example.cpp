// Storm 2.0. Compile once for the standalone study or with STORM_KITS for the squad.
#include "../material/src/wear.hpp"
#ifdef STORM_KITS
// The original renderer already owns the same shape primitives.
#define STORM_SHARED_SHAPE_HPP
#include <warhammer-storm-characters/characters.hpp>
#include <warhammer-storm-environment/environment.hpp>
#else
#include "../material/src/skyline.hpp"
#endif

#if defined(_WIN32)
#define API extern "C" __declspec(dllexport)
#else
#define API extern "C"
#endif

static_assert(sizeof(Vertex)==13*sizeof(float));
API const unsigned char* wear(){return patina();}
API const Vertex* vertices(){return mesh.data();}

API int terrain(){
    mesh.clear();
    engine.seed(8131);
#ifdef STORM_KITS
    storm::city();
#else
    for(double side:{-1.,1.}){
        district::hall(F{{5.2*side,0,-6.7}}.ry(-.28*side),1.08,2.1,3.8,3);
        district::flue(F{{4.7*side,0,-4.2}},.51,6.2,1);
    }
#endif
    return int(mesh.size());
}

namespace preview {
void store(float* o,V a){o[0]=a.x;o[1]=a.y;o[2]=a.z;}
void spark(V p,V end,V eye,double radius,V energy){
    auto r=unit(cross(end-p,eye-p))*radius;
    auto vertex=[&](V x,double u,double v){return Vertex(x,Y,energy,{u,v,0},4);};
    auto a=vertex(p-r,-1.,0),b=vertex(p+r,1.,0),c=vertex(end+r,1.,1.),d=vertex(end-r,-1.,1.);
    mesh.insert(mesh.end(),{a,b,c,a,c,d});
}

void weather(double t,V eye){
    engine.seed(772);
    constexpr int squall=43871;
    for(int i=0;i<squall;i++){
        double y=frac(rnd()-rnd(.76,1.52)*t)*7.;
        V p{rnd(-6.,6.)-.126*y,y,rnd(-18.,29.)};
        double size=rnd(.00042,.00143);
        double b=rnd(.054,.227);
        double d=len(p-eye);
        if(d>18.||d<.54)continue;
        V wet=mix(V{.46,.695,.77},V{1.,.51,.23},smooth(1.,4.,abs(p.x)));
        double rainLight=.48+1.84*smooth(.046,.21,b);
        spark(p,p+V{-.022,.126,.013},eye,size*min(1.97,.83+.27*d),
            wet*(b*rainLight*smooth(.46,2.,d)*smooth(18.,7.,d)));
    }
}

#ifndef STORM_KITS
// A brass escapement surrounded by enamel wedges and inset pins.
void dial(F center,double seconds){
    auto ring=center.rx(pi/2);
    lathe(ring,{{-.133,0,0},{-.133,1.,1.},{0.,1.,1.},{.03,.86,.86},
                {.026,.45,.45},{.019,0.,0.}},deep,96);
    band(ring,0,1.03,1.03,.049,brass);
    band(ring,.037,.704,.704,.022,gold);
    for(int i=0;i<32;++i){
        F tile=center.rz(i*tau/32.).at({0,.847,.057});
        plate(tile,{.072,.125,.043},i%4?blue:edge,.018);
        bolt(tile.at({0,.02,.055}),.024,steel);
    }
    for(int i=0;i<9;++i){
        F spoke=center.rz(i*tau/9.+.45*seconds);
        plate(spoke.at({0,.387,.11}),{.081,.278,.047},brass,.026);
        plate(spoke.at({0,.39,.166}),{.042,.193,.019},iron,.009);
    }
    orb(center.at({0,0,.151}),{.218,.218,.14},steel,.21,32);
    orb(center.at({0,0,.235}),{.129,.129,.107},V{3.6,.72,.071},3,24);
}
#endif
}

// Camera state is explicit. No edit list or film assets are needed.
API int stage(double seconds,float *out,int reverse){
    mesh.clear();
    V eye,aim,lamp,hip;
    double lens;
#ifdef STORM_KITS
    auto actor=storm::character(seconds,0,2);
    for(int i=1;i<5;++i)storm::character(seconds,i,1);
    hip=actor.pelvis;
    lamp=actor.lamp;
    double z=hip.z;
    if(reverse){
        storm::beacon(seconds);
        eye={.42,.51,z-3.85};
        aim={0,2.01,z+.61};
        lens=.526;
    }else{
        eye={-.29,.959,z+3.99};
        aim={0,1.13,z+.02};
        lens=.374;
    }
#else
    (void)reverse;
    hip={0,1.41,0};
    lamp=hip+V{0,0,.47};
    eye={.74*sin(.6*seconds),1.33,3.72};
    aim=hip;
    lens=.385;
    preview::dial(F{hip}.ry(.18*cos(seconds)),seconds);
#endif
    auto camera=forward(eye,eye+(eye-aim));
    V axes[]={eye,camera.x,camera.y,camera.z*(-1.),lamp,hip};
    for(int i=0;i<6;++i)preview::store(out+3*i,axes[i]);
    out[18]=float(lens);
    out[19]=reverse?4.f:1.f;
    out[20]=float(len(eye-aim)-.15);
    out[21]=0.f;
    out[42]=float(mesh.size());
    preview::weather(seconds,eye);
    return int(mesh.size());
}
