#pragma once
#include "shape.hpp"

// One metre of cuts. Adjacent channels hold the dark groove, chipped lip and pitting.
// Each stroke has a taper and ragged edge, and crosses tile seams without ending there.
const unsigned char* patina(){
    constexpr int width=2048;
    static vector<unsigned char> map(width*width*4);
    engine.seed(33541);
    auto stamp=[&](double x,double y,int layer,double value){
        auto &sample=map[4*((int(y)&2047)*width+(int(x)&2047))+layer];
        sample=max(sample,(unsigned char)(255*sat(value)));
    };
    for(int k=0;k<1890;k++){
        double x=rnd(0,width),y=rnd(0,width),a=rnd(-pi,pi);
        double size=k<54?rnd(83,296):k<419?rnd(19,98):rnd(5,32);
        int teeth=k%7==0?4:1;
        for(int j=0;j<teeth;j++){
            double angle=a+rnd(-.032,.032),dx=cos(angle),dy=sin(angle);
            double off=j*rnd(3,8),l=size*rnd(.46,1.08),w=rnd(.51,1.8)+size*.0057;
            double power=rnd(.44,.996);
            for(double u=0;u<l;u+=.65){
                double t=u/l;
                double b=sin(pi*t);
                double broad=w*pow(b,.68)*rnd(.64,1.31);
                double curl=sin(u*.039)*.47+sin(t*3.)*l*.009;
                for(double i=-broad-2.;i<=broad+2.;i+=.86){
                    double s=off+i+curl;
                    double px=x+u*dx-dy*s,py=y+u*dy+dx*s;
                    double cut=sat(broad+.6-abs(i))*power;
                    stamp(px,py,0,cut);
                    stamp(px,py,1,sat(.97-abs(i+.58*broad))*power*b);
                }
            }
        }
    }
    for(int i=0;i<1360;i++){
        double x=rnd(0,width),y=rnd(0,width),r=i<21?rnd(6,18):rnd(.71,4.7);
        for(int j=0;j<13;j++){
            double u=x+r*rnd(-1.6,1.6),v=y+r*rnd(-1.3,1.3),b=r*rnd(.14,.72);
            for(double k=-b;k<=b;k++)
                for(double l=-b;l<=b;l++){
                    double d=hypot(k,l);
                    stamp(u+k,v+l,2,sat((b-d)*1.24+.38)*rnd(.47,1.));
                }
        }
    }
    for(int i=0;i<4500;i++){
        double x=rnd(0,width),y=rnd(0,width),r=rnd(.51,3.8);
        for(double k=-r;k<=r;k++)for(double l=-r;l<=r;l++){
            double d=hypot(k,l)/r;
            stamp(x+k,y+l,3,sat(1.-d*d));
        }
    }
    return map.data();
}
