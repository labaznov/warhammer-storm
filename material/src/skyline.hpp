#pragma once
#include "shape.hpp"

// Terraced furnace halls. Each plant has a broad masonry base, a stepped
// roofline and a family of tapered flues of different ages.
namespace district {
constexpr double shell=3.26;
const V clinker{.019,.025,.026},soot{.011,.016,.018},oxide{.043,.031,.023};

void flue(F f,double radius,double height,int age){
    double r=radius,h=height;
    lathe(f,{{0,r,r},{h*.16,r*.86,r*.86},{h*.25,r*.65,r*.65},
             {h*.71,r*.41,r*.41},{h*.79,r*.27,r*.27},
             {h,r*.12,r*.12},{h,0,0}},age%2?clinker:soot,9,shell);
    for(double level:{.21,.43,.69}){
        double lip=r*(1.1-level);
        cyl(f({0,h*level,0}),f({0,h*level+r*.16,0}),lip,oxide,shell,9);
    }
    // Narrow upright ribs run up the lower stack.
    for(double side:{-1.,1.}){
        cyl(f({side*.8*r,0,r*.34}),f({side*.44*r,h*.52,r*.34}),
            .115*r,iron,shell,6,.067*r);
    }
}

void furnace(F wall,double heat,double r){
    plate(wall,{r+.017,r*1.25+.018,.025},soot,.009,shell);
    // A window lies directly on its recess, never a camera-facing particle.
    auto face=wall.at({0,0,.027});
    double h=r*1.17;
    quad(face({-r,-h,0}),face({r,-h,0}),face({r,h,0}),face({-r,h,0}),
         V{1.,.284,.087}*heat,4);
}

void hall(F f,double w,double roof,double rise,int seed){
    plate(f.at({0,roof*.45,0}),{w,roof*.55,w*.53},clinker,.077,shell);
    plate(f.at({0,roof-.09,0}),{w*1.03,.094,w*.58},soot,.025,shell);
    for(int i=-3;i<=3;i++){
        double x=i*.29*w;
        int a=seed+i+3;
        double ledge=roof*(.68+.037*(a%4));
        plate(f.at({x,ledge*.49,w*.54}),{w*.061,ledge*.51,w*.086},
              a%3?soot:oxide,.023,shell);
    }
    // Pairs of different size share a sill. The next bay is dark.
    double shift=seed%2?.13:-.11;
    auto bay=f.at({w*(shift-.47),roof-.33,w*.53});
    furnace(bay,5.1,.035);
    furnace(bay.at({.123,.013,0}),2.45,.026);
    if(seed%3)furnace(bay.at({.257,-.018,0}),1.23,.019);
    furnace(f.at({w*(.67-shift),roof-.267,w*.53}),3.8,.031);
    // A recessed clerestory steps upward behind the furnace gallery.
    double offset=seed%2?.24:-.27;
    auto tower=f.at({offset*w,roof-.04,-w*.06});
    plate(tower.at({0,rise*.14,0}),{w*.48,rise*.14,w*.39},soot,.038,shell);
    plate(tower.at({0,rise*.25,0}),{w*.53,.058,w*.43},oxide,.021,shell);
    auto loft=tower.at({-w*.18,rise*.132,w*.39});
    furnace(loft,seed%2?5.3:3.2,.038);
    if(seed%2)furnace(loft.at({.14,.017,0}),2.33,.025);
    if(seed%3==2)furnace(loft.at({w*.49,-.034,0}),1.78,.016);
    flue(tower.at({0,rise*.26,0}),w*.215,rise*.77,seed);
    flue(tower.at({w*.32,rise*.26,w*.11}),w*.103,rise*.43,seed+1);
    for(int i=0;i<5;i++){
        double x=(i*.417-.84)*w;
        double length=rise*(.24+.064*((i*5+seed)%7));
        flue(f.at({x,roof-.04,w*(i%2?.31:-.32)}),w*.117,length,seed+i);
    }
}
}

void skyline(){
    // A lower spur enters the tighter portrait before the bank comes into view.
    district::hall(F{{6.93,0,-2.36}}.ry(-.54),.93,3.01,2.1,4);
    district::hall(F{{9.46,0,-5.26}}.ry(-.55),1.18,4.23,3.02,5);
    // The longer east bank climbs away from the road, framing the turn.
    district::hall(F{{8.4,0,2.1}}.ry(-.62),.93,2.95,2.87,2);
    district::hall(F{{10.65,0,2.2}}.ry(-.78),1.27,4.14,3.8,5);
    district::hall(F{{12.76,0,3.65}}.ry(-.88),1.54,5.75,4.45,3);
    // Lower broken furnaces across the valley, visible on the return arc.
    district::hall(F{{-10.7,0,-1.7}}.ry(.55),1.41,3.2,2.93,4);
    district::hall(F{{-14.4,0,1.3}}.ry(.81),1.08,4.34,2.14,7);
    district::flue(F{{-5.73,0,-4.32}},.36,3.31,5);
    district::flue(F{{-5.19,0,-4.03}},.23,2.57,6);
    district::flue(F{{-4.91,0,-4.78}},.15,2.14,3);
}
