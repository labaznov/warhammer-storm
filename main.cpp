// Warhammer Storm. An armoured tide gate in a travelling inspection light.
#include <algorithm>
#include <charconv>
#include <cmath>
#include <fstream>
#include <iostream>
#include <string_view>

using std::abs;
using std::min;
using std::max;
constexpr double pi = 3.141592653589793;
constexpr int width = 1024, height = 576;

struct Vec {
    double x, y, z;
    Vec operator+(Vec b) const { return {x+b.x, y+b.y, z+b.z}; }
    Vec operator-(Vec b) const { return {x-b.x, y-b.y, z-b.z}; }
    Vec operator*(Vec b) const { return {x*b.x, y*b.y, z*b.z}; }
    Vec operator*(double k) const { return {x*k, y*k, z*k}; }
};

double dot(Vec a, Vec b) { return a.x*b.x+a.y*b.y+a.z*b.z; }
Vec cross(Vec a, Vec b) {
    return {a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x};
}
Vec unit(Vec a) { return a*(1/sqrt(dot(a,a))); }
double clamp(double x) { return std::clamp(x,0.,1.); }
double fraction(double x) { return x-floor(x); }
double square(double x) { return x*x; }
double smooth(double a, double b, double x) {
    double t = clamp((x-a)/(b-a));
    return t*t*(3-2*t);
}
double hash(double x, double y) {
    double a = fraction(x*.1031), b = fraction(y*.11369);
    double c = (a+b)*(a+b+19.19);
    return fraction((a+c)*(b+c)*17.17);
}
double noise(double x, double y) {
    double i = floor(x), j = floor(y);
    double u = smooth(0,1,x-i), v = smooth(0,1,y-j);
    return std::lerp(std::lerp(hash(i,j),hash(i+1,j),u),
                     std::lerp(hash(i,j+1),hash(i+1,j+1),u),v);
}

// Cross section of a rolled strip. Keep the corner circular in section.
double roundel(double x, double y, double radius) {
    return min(max(x,y),0.)+sqrt(square(max(x,0.))+square(max(y,0.)))-radius;
}

// One revolved profile, with radial seams through the blue mantling only.
double gate(Vec p) {
    double r = sqrt(p.x*p.x+p.y*p.y);
    double a = atan2(p.y,p.x);
    double seam = r*abs(sin(7*a))/7;
    double vault = .185-.62*square(r-.93);
    double shell = roundel(abs(r-.93)-.293,abs(p.z-vault)-.094,.048);
    shell = roundel(shell+.018,.031-seam,.018);
    double lip = roundel(abs(r-1.225)-.042,abs(p.z-.214)-.082,.019);
    double collar = roundel(abs(r-.607)-.031,abs(p.z-.138)-.148,.015);
    double seat = roundel(abs(r-.956)-.286,abs(p.z+.09)-.097,.028);
    double lugs = roundel(abs(r-1.282)-.032,abs(p.z+.087)-.085,.019);
    lugs = max(lugs,r*abs(sin(21*a))/21-.043);
    double flange = roundel(abs(r-.54)-.041,abs(p.z-.017)-.077,.018);
    double hub = roundel(r-.2,abs(p.z+.195)-.234,.041);
    double fins = max(max(r-.55,abs(p.z+.225)-.067),
                      r*abs(sin(13*(a+.58*r)))/13-.024);
    return min(min(min(shell,lip),min(collar,seat)),min(min(lugs,flange),min(hub,fins)));
}

Vec normal(Vec p) {
    constexpr double h=.0004;
    Vec x{h,0,0}, y{0,h,0}, z{0,0,h};
    return unit({gate(p+x)-gate(p-x),gate(p+y)-gate(p-y),gate(p+z)-gate(p-z)});
}

// The chart lives on the gate. The camera, rain and light move independently.
struct Finish {
    Vec tint;
    double relief, gloss;
};

Finish finish(double r, double u, double z) {
    double grain = noise(344*r,344*u);
    double pits = noise(106*r,106*u);
    double age = noise(12*r,10*u);
    double grit = .53*pits+.26*grain+.21*age;
    double v = fraction(u*7/pi);
    double edge = min(v,1-v);
    double cut = abs(r-.77-.19*v-.01*grit);
    double scrape = (1-smooth(.002,.012,cut))*smooth(.08,.27,v)*(1-smooth(.68,.88,v));
    double depth = grit+.23*exp(-edge*21)+.53*scrape;
    double primer = smooth(.69,.75,depth);
    double bare = smooth(.76,.853,depth);
    Vec alloy = Vec{.41,.4,.36}*(.45+.72*grain);
    Vec colour = Vec{.024,.102,.31}*(.41+.8*age+.38*pits);
    colour = colour*(1-.95*primer)+Vec{.016,.009,.006}*primer;
    colour = colour*(1-bare)+alloy*bare;
    double gloss = .094+.57*bare;
    double relief = .0011*grain+.0016*pits-.002*primer-.0018*bare-.003*scrape;
    if (r<.565 || z<.025 || r>1.287) {
        colour = Vec{.052,.063,.077}*(.5+grit);
        gloss = .33;
    } else if (r>1.163 || r<.654) {
        double centre = r>1 ? 1.225 : .607;
        double line = abs(abs(r-centre)-.029);
        double slash = abs(fraction(u*112/pi+(r-centre)*16)-.5);
        double engraving = max(1-smooth(.001,.004,line),
            (1-smooth(.035,.135,slash))*(1-smooth(.011,.022,abs(r-centre))));
        colour = Vec{.64,.315,.072}*((.31+.8*grit)*(1-.86*engraving));
        relief -= .0035*engraving;
        gloss = .43;
    } else {
        double groove = min(abs(r-1.12),abs(r-.709));
        double rebate = 1-smooth(.002,.006,groove);
        double stud = sqrt(square(r-1.067)+square(.45*(edge-.14)));
        double bolt = 1-smooth(.012,.021,stud);
        relief += .009*bolt-.004*rebate;
        colour = colour*((1-bolt)*(1-.85*rebate))+alloy*bolt;
    }
    return {colour,relief,gloss};
}

Vec shade(Vec p, Vec view, double t, double pulse) {
    double r = max(.001,sqrt(p.x*p.x+p.y*p.y));
    double a = atan2(p.y,p.x);
    Vec radial{p.x/r,p.y/r,0}, tangent{-radial.y,radial.x,0};
    Finish coat = finish(r,a,p.z);
    constexpr double h=.002;
    Vec slope = radial*((finish(r+h,a,p.z).relief-coat.relief)/h)
              + tangent*((finish(r,a+h/r,p.z).relief-coat.relief)/h);
    Vec face = normal(p);
    Vec n = unit(face-(slope-face*dot(slope,face))*.47);
    double ao = clamp(.31+4*gate(p+face*.08)+1.8*gate(p+face*.21));
    Vec colour = coat.tint*(.32+.22*n.y);
    auto lamp = [&](Vec direction, Vec power) {
        Vec l = unit(direction);
        double visibility = clamp(.46+4*gate(p+face*.012+l*.142));
        double diffuse = clamp(dot(n,l));
        double specular = pow(clamp(dot(n,unit(l+view))),56)*coat.gloss*3;
        return power*(coat.tint*diffuse+Vec{1,.96,.93}*specular)*visibility;
    };
    Vec cold{2.8-1.15*t,1.65,.53};
    colour = colour+lamp(cold-p,{1.27,2.1,2.95});
    colour = colour+lamp({-1.,.52,-.65},{.37,.93,1.5});
    Vec source = Vec{.98,-.38,1.34}-p;
    colour = colour+lamp(source,Vec{22,5.3,.97}*(pulse/(.34+dot(source,source))));
    double fresnel = pow(1-clamp(dot(n,view)),4);
    return colour*ao+Vec{.35,.56,.67}*(fresnel*(.53+.46*face.y));
}

double rain(double x, double y, double time, double scale) {
    double u = (x-.168*y)*scale;
    double i = floor(u);
    double v = y*scale*.054+time*(7.6+hash(i,59)*3)+hash(i,22);
    double seed = hash(i,floor(v));
    return smooth(.72,.99,seed)*(1-smooth(.005,.057,abs(fraction(u)-.5)))*
           smooth(.03,.31,fraction(v))*(1-smooth(.31,.82,fraction(v)));
}

Vec picture(int x, int y, int frame) {
    double t = frame/24.;
    double pulse = frame>=102 ? exp(-(frame-102)*.195) : 0;
    double u = (x+.5-width*.5)/height, v = (.5*height-y-.5)/height;
    Vec eye{2.32-.245*t,.34+.43*sin(t*.71),2.27+.16*t};
    Vec forward = unit(Vec{.31,.27,0}-eye);
    Vec right = unit(cross(forward,{.1,1,0}));
    Vec ray = unit(forward*1.29+right*u+cross(right,forward)*v);
    double d = (eye.z-.35)/(-ray.z);
    bool hit = false;
    for (int i=0; i<80 && d<7; ++i) {
        Vec p = eye+ray*d;
        if (p.z<-.5) break;
        double distance = gate(p);
        if (distance<.00037) { hit=true; break; }
        d += .79*distance;
    }
    double mist = .61*noise(u*3-t*.21,4*v)+.26*noise(7*u-t*.36,11*v)
                +.13*noise(20*u-t*.61,26*v);
    Vec air = Vec{.19,.347,.46}*((.5+v)*(.19+1.63*mist))
            + Vec{1,.33,.079}*(pulse*(.31-.23*v));
    Vec light = air;
    if (hit) {
        double fog = 1-exp(-.027*d*mist);
        light = shade(eye+ray*d,ray*(-1),t,pulse)*(1-fog)+air*fog;
    }
    double streak = rain(u,v,t,64)*.58+rain(u,v,t,97)*.26+rain(u,v,t,29)*.32;
    light = light+(Vec{.33,.48,.56}+Vec{1,.35,.08}*pulse)*streak;
    return light*(1.13-.48*(u*u+v*v));
}

unsigned char channel(double x) {
    return static_cast<unsigned char>(255.99*sqrt(clamp(x/(1+x))));
}

int main(int argc, char **argv) {
    int frame = -1;
    std::string_view text = argc==3 ? argv[1] : "";
    auto end = text.data()+text.size();
    auto result = std::from_chars(text.data(),end,frame);
    if (result.ec!=std::errc{} || result.ptr!=end || frame<0 || frame>=144) {
        std::cerr << "Usage: storm FRAME(0..143) FILE.ppm\n";
        return 2;
    }
    std::ofstream out(argv[2],std::ios::binary);
    out << "P6\n" << width << " " << height << "\n255\n";
    for (int y=0; y<height && out; ++y) {
        unsigned char row[width*3];
        for (int x=0; x<width; ++x) {
            Vec light = picture(x,y,frame);
            row[3*x]=channel(light.x);
            row[3*x+1]=channel(light.y);
            row[3*x+2]=channel(light.z);
        }
        out.write(reinterpret_cast<const char*>(row),sizeof row);
    }
    out.close();
    if (!out) {
        std::cerr << "Cannot write " << argv[2] << "\n";
        return 1;
    }
}
