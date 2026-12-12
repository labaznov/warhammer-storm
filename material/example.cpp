// Minimal host mesh for the storm material. All distances are in metres.
#include "src/shape.hpp"
#include "src/wear.hpp"
#include "src/skyline.hpp"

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
    district::hall(F{{-5.8,0,-6.7}}.ry(.28),1.08,2.1,3.8,3);
    district::hall(F{{5.2,0,-5.7}}.ry(-.27),1.2,2.2,2.6,8);
    district::flue(F{{6.5,0,-7.2}},.51,6.2,1);
    return int(mesh.size());
}

void streak(V a,V b,V eye,double radius,V color,double mode=4){
    V tangent=unit(cross(b-a,a-eye))*radius;
    auto vertex=[&](V p,double u,double v){return Vertex(p,Y,color,{u,v,0},mode);};
    auto p=vertex(a-tangent,-1,0),q=vertex(a+tangent,1,0);
    auto r=vertex(b+tangent,1,1),s=vertex(b-tangent,-1,1);
    mesh.insert(mesh.end(),{p,q,r,p,r,s});
}

// Keep a single rain field in space while its drops advance.
void rain(V eye,double time){
    const V acid{.27,1.34,.009};
    engine.seed(341);
    // Perspective streaks travel in a repeating volume, depth tested against the scene.
    for(int i=0;i<25700;i++){
        double x=rnd(-12,12),h=rnd(),z=rnd(0,24),v=rnd(7,14);
        double y=frac(h-time*v/11)*11;
        double d=frac((z+eye.z)/24)*24;
        double wind=rnd(.81,1.72);
        V p={x-y*wind/v,y,eye.z-d};
        double size=min(.00068*d,rnd(.00035,.00119)+d*.000146);
        double power=rnd(.046,.342)*(.3+.7*smooth(.22,1.26,d))*(1-smooth(5,24,d)*.78);
        double shutter=min(rnd(.006,.013),.078*d/v);
        if(abs(x-eye.x)>d*1.44+3||d<.26)continue;
        streak(p,p+V{-wind,v,0}*shutter,eye,size,acid*power,5);
    }
    for(int i=0;i<2610;i++){
        double u=frac(rnd()+time*rnd(1.88,3.6)),x=rnd(-5,5);
        double z=eye.z-frac((eye.z+rnd(0,14))/14)*14;
        V a{x,.002,z};
        double h=rnd(.004,.033)*sin(pi*u);
        V p=a+V{u*.031,h,0};
        streak(p,p+V{.003,.011,0},eye,.002,acid*(.281*(1-u)),4);
    }
}

// Replace this function to test another model. The shutter rotates inside a fixed rim.
void gate(F pivot,double time){
    for(double side:{-1.,1.}){
        auto post=pivot.at({side*.69,-.55,-.24});
        plate(post,{.182,.94,.223},iron,.061);
        plate(post.at({0,-.17,.236}),{.12,.716,.03},blue);
        plate(post.at({0,-.75,.261}),{.144,.06,.02},brass);
        plate(post.at({0,-.85,0}),{.32,.19,.38},deep,.072);
    }
    auto ring=pivot.rx(pi/2);
    lathe(ring,{{-.28,0,0},{-.28,1.05,1.05},{-.24,1.14,1.14},{.008,1.14,1.14},
                {.065,1.08,1.08},{.065,.51,.51},{.056,0,0}},deep,112);
    band(ring,.02,1.143,1.143,.047,brass);
    band(ring,.115,.764,.764,.075,gold);
    for(int k=0;k<24;k++){
        auto frame=pivot.rz(tau*k/24);
        auto shoe=frame.at({0,.94,.082});
        plate(shoe,{.118,.184,.078},k%3?blue:edge,.023);
        plate(shoe.at({0,.142,.08}),{.101,.027,.014},brass,.009);
        bolt(shoe.at({0,.052,.082}),.026,steel);
        for(double side:{-1.,1.})plate(shoe.at({.043*side,-.068,.078}),{.009,.047,.006},iron,.003);
    }
    auto wheel=pivot.rz(.27*time+.15*sin(time));
    for(int k=0;k<12;k++){
        auto leaf=wheel.rz(tau*k/12).at({.021,.441,.116}).rz(.232).ry(-.29);
        plate(leaf,{.145,.292,.039},blue,.018);
        plate(leaf.at({.115,.009,.038}),{.012,.253,.006},brass,.005);
    }
    auto hub=wheel.rx(pi/2);
    lathe(hub,{{.155,.332,.332},{.238,.332,.332},{.284,.287,.287},{.284,0,0}},iron,72);
    band(hub,.255,.327,.327,.039,brass);
    for(int k=0;k<8;k++)bolt(wheel.rz(tau*k/8).at({0,.218,.284}),.028);
    for(int k=0;k<3;k++){
        auto stripe=wheel.rz(tau*k/3).at({0,.103,.288});
        plate(stripe,{.026,.061,.012},gold,.009);
    }
}

API int stage(double time,float *out){
    mesh.clear();
    V eye{-.97+1.93*smooth(.0,6.,time),1.18+.126*cos(time),3.47-.43*smooth(0.,6.,time)};
    V centre{0,1.45,0};
    auto camera=forward(eye,eye+(eye-centre));
    gate(F{centre}.ry(-.13),time);
    out[0]=float(mesh.size());
    V axes[]={eye,camera.x,camera.y,camera.z*(-1),centre};
    for(int i=0;i<5;i++){
        out[1+3*i]=float(axes[i].x);
        out[2+3*i]=float(axes[i].y);
        out[3+3*i]=float(axes[i].z);
    }
    rain(eye,time);
    return int(mesh.size());
}
