#version 430
in vec3 pos,nor,colour,local;
in float material;
uniform vec3 eye,rightward,up,look;
uniform float lens,mirror;
out vec3 P,N,C,U;
flat out float M;
flat out float stamp;
void main(){
    P=pos;N=nor;C=colour;U=local;stamp=floor(material*.125);
    M=material-8.*stamp;
    vec3 q=vec3(pos.x,pos.y*mirror,pos.z)-eye;
    float w=dot(q,look);
    gl_Position=vec4(dot(q,rightward)*.5625/lens,dot(q,up)/lens,w*1.00032-.07001,w);
}
