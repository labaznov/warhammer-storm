#pragma once
#include <cmath>
#include <vector>
#include <algorithm>
#include <random>
#include <array>
using namespace std;
constexpr double pi=3.141592653589793, tau=2*pi;
double sat(double x){return clamp(x,0.,1.);}
double mix(double a,double b,double t){return a+(b-a)*t;}
double smooth(double a,double b,double v){double u=sat((v-a)/(b-a));return u*u*(3-2*u);}
double frac(double a){return a-floor(a);}

// Position, direction or linear reflectance.
struct V{
    double x,y,z;
    V(double x=0,double y=0,double z=0):x(x),y(y),z(z){}
    V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
    V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
    V operator*(double k)const{return {x*k,y*k,z*k};}
    V operator*(V k)const{return {x*k.x,y*k.y,z*k.z};}
};
V X{1,0,0},Y{0,1,0},Z{0,0,1};
double dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
double len(V a){return sqrt(dot(a,a));}
V unit(V a){return a*(1./max(1e-10,len(a)));}
V mix(V a,V b,double t){return a+(b-a)*t;}

// Orthonormal frame for nested pieces, following study 530.
struct F{
    V o,x=X,y=Y,z=Z;
    V dir(V p)const{return x*p.x+y*p.y+z*p.z;}
    V operator()(V p)const{return o+dir(p);}
    F at(V p)const{return {o+dir(p),x,y,z};}
    F rx(double a)const{return {o,x,y*cos(a)+z*sin(a),z*cos(a)-y*sin(a)};}
    F ry(double a)const{return {o,x*cos(a)-z*sin(a),y,z*cos(a)+x*sin(a)};}
    F rz(double a)const{return {o,x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z};}
};
F upright(V a,V b,V side=X){
    auto y=unit(b-a),z=unit(cross(side,y));
    return {a,cross(y,z),y,z};
}
F forward(V a,V b){auto z=unit(b-a),x=unit(cross(Y,z));return {a,x,cross(z,x),z};}
V bend(V a,V b,V pole,double l,double m){
    V n=unit(b-a);
    double k=(l*l-m*m+dot(b-a,b-a))/(2*len(b-a));
    return a+n*k+unit(pole-n*dot(n,pole))*sqrt(max(0.,l*l-k*k));
}

// Packed GPU input, retaining local coordinates for scratches.
struct Vertex{
    float data[13];
    Vertex(V p,V n,V c,V uv,double m){
        double values[]={p.x,p.y,p.z,n.x,n.y,n.z,c.x,c.y,c.z,uv.x,uv.y,uv.z,m};
        for(int k=0;k<13;k++)data[k]=values[k];
    }
};
vector<Vertex> mesh;
void tri(V a,V b,V c,V paint,double m=0){
    V n=unit(cross(b-a,c-a));
    for(auto p:{a,b,c})mesh.emplace_back(p,n,paint,p,m);
}
void quad(V a,V b,V c,V d,V paint,double m=0){
    tri(a,b,c,paint,m);tri(a,c,d,paint,m);
}
V blue{.023,.069,.202},edge{.037,.102,.279},deep{.009,.03,.095},iron{.044,.058,.068},steel{.196,.222,.24},black{.009,.012,.017},gold{.514,.289,.099},brass{.347,.151,.032},white{.73,.78,.72},red{.31,.012,.005};
mt19937 engine(8131);
double rnd(double lo=0,double hi=1){return mix(lo,hi,engine()/4294967296.);}

// Elliptic armour rings with nonuniform radii and fore-aft offset.
struct Ring{double h,x,z,off=0;};
void lathe(F f,initializer_list<Ring> rings,V c,int n=32,double m=0){
    auto r=rings.begin();
    for(auto s=r+1;s!=rings.end();s++,r++){
        auto point=[&](Ring k,double t){return V{sin(t)*k.x,k.h,cos(t)*k.z+k.off};};
        auto surface=[&](double t){return V{sin(t)/max(.001,r->x+s->x),0,cos(t)/max(.001,r->z+s->z)};};
        auto normal=[&](double t,Ring k){
            if(m>2.&&m<2.5){
                return f.dir(unit(V{sin(t),max(0.,(k.h+.036)/.414)*1.12*max(.0001,.377/max(k.x,.0001)),cos(t)}));
            }
            if(abs(s->h-r->h)>.072&&abs(r->x-s->x)<.051){
                return f.dir(unit(unit(surface(t))+Y*((r->x-s->x)/(s->h-r->h))));
            }
            return f.dir(unit(cross(V{cos(t)*(r->x+s->x),0,-sin(t)*(r->z+s->z)},point(*s,t)-point(*r,t))));
        };
        auto vert=[&](Ring k,double t){auto p=point(k,t);return Vertex(f(p),normal(t,k),c,p,m);};
        auto a=vert(*r,0),b=vert(*s,0);
        for(int i=1;i<=n;i++){
            double t=tau*i/n;
            auto d=vert(*r,t),e=vert(*s,t);
            mesh.insert(mesh.end(),{a,d,e,a,e,b});a=d;b=e;
        }
    }
}
void orb(F f,V s,V c,double m=0,int n=20){
    auto point=[&](double t,double h){
        V d{cos(h)*sin(t),sin(h),cos(h)*cos(t)};
        return Vertex(f(d*s),f.dir(unit(d*V{1/s.x,1/s.y,1/s.z})),c,d*s,m);
    };
    for(int j=0;j<n/2;j++){
        double h=tau*j/n-pi*.5,k=h+tau/n;
        auto a=point(0,h),b=point(0,k);
        for(int i=1;i<=n;i++){
            auto d=point(tau*i/n,h),e=point(tau*i/n,k);
            mesh.insert(mesh.end(),{a,d,e,a,e,b});a=d;b=e;
        }
    }
}
void cyl(V a,V b,double r,V c,double m=0,int n=16,double top=-1){
    if(top<0)top=r;
    double h=len(b-a);
    lathe(upright(a,b,abs(unit(b-a).x)>.9?Y:X),{{0,0,0},{0,r,r},{h,top,top},{h,0,0}},c,n,m);
}
void plate(F f,V s,V c,double e=.012,double m=0){
    auto start=mesh.size();
    F anchor=f;
    e=min({e,s.x*.81,s.y*.81,s.z*.81});
    for(int k=0;k<3;k++){
        for(double sign:{-1.,1.}){
            double h=sign*s.z;
            quad(f({-s.x+e,-s.y+e,h}),f({s.x-e,-s.y+e,h}),f({s.x-e,s.y-e,h}),f({-s.x+e,s.y-e,h}),c,m);
            for(double j:{-1.,1.}){
                quad(f({(s.x-e)*j,-s.y+e,h}),f({s.x*j,-s.y+e,h-sign*e}),f({s.x*j,s.y-e,h-sign*e}),f({(s.x-e)*j,s.y-e,h}),c,m);
                if(k==0)for(double i:{-1.,1.}){
                    tri(f({(s.x-e)*j,(s.y-e)*i,h}),f({s.x*j,(s.y-e)*i,h-sign*e}),f({(s.x-e)*j,s.y*i,h-sign*e}),c,m);
                }
            }
        }
        f={f.o,f.y,f.z,f.x};s={s.y,s.z,s.x};
    }
    if(m==0){
        for(auto index=start;index<mesh.size();index++){
            auto &a=mesh[index].data;
            V d=V{a[0],a[1],a[2]}-anchor.o;
            a[9]=dot(d,anchor.x)+.39*s.x;
            a[10]=dot(d,anchor.y)+.93*s.y;
            a[11]=dot(d,anchor.z);
        }
    }
}
void band(F f,double y,double x,double z,double h,V c){
    lathe(f,{{y-h,x*.96,z*.96},{y-h*.75,x,z},{y+h*.75,x,z},{y+h,x*.96,z*.96}},c);
}
void bolt(F f,double r=.014,V c=steel){
    cyl(f.o,f({0,0,r*.51}),r,c,0,8);
    cyl(f({0,0,r*.51}),f({0,0,r*.55}),r*.44,black,0,6);
}
void cable(F f,V a,V b,V d,double r,V c,int n=14){
    for(int i=0;i<n;i++){
        auto p=[&](double j){double t=j/n;return f(mix(mix(a,b,t),mix(b,d,t),t));};
        cyl(p(i),p(i+1),r,i%2?c:c*.66,0,10);
    }
}
