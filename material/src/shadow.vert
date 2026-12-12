#version 430
in vec3 pos;
#include
void main(){gl_Position=vec4(shadowPoint(pos),1.);}
