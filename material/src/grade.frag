#version 430
in vec2 uv;
out vec4 frag;
uniform sampler2D plate;
uniform float t;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec3 curve(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
    vec3 linear=texture(plate,uv).rgb;
    vec3 col=pow(curve(max(vec3(.0005),linear*.743-.001)),vec3(.465));
    float luma=dot(col,vec3(.2126,.7152,.0722));
    float selective=smoothstep(.44,1.19,max(linear.r,linear.g))*.24;
    float rain=smoothstep(.012,.14,linear.g-max(linear.r,linear.b));
    col=mix(vec3(luma),col,.675+selective+.392*rain);
    col=col*vec3(1.025,1.014,.99)+vec3(.009,.023,.032)*(1.-col)*(1.-col);
    float low=smoothstep(2.4,6.1,t);
    float red=smoothstep(.15,.55,linear.r-max(linear.g,linear.b));
    col=mix(col,col*vec3(.849,.951,.976)+vec3(.0,.018,.019)*(1.-luma),low*(1.-red));
    float slate=smoothstep(4.15,5.21,t)*(1.-.87*red);
    float grade=smoothstep(.29,.69,luma);
    vec3 neutral=col*vec3(.87,.902,.859)-vec3(.015,.017,.024);
    neutral+=vec3(.004,.012,.014)*(1.-smoothstep(.03,.20,luma));
    col=mix(col,max(neutral,vec3(.015,.042,.044)),slate*(1.-grade)*.92*smoothstep(.01,.27,uv.y));
    // Hold the lower mids down while turning past the furnace.
    float pose=smoothstep(4.14,5.04,t)*(1.-smoothstep(6.07,6.99,t));
    float density=pose*(1.-smoothstep(.17,.48,luma))*smoothstep(.018,.11,luma);
    col*=mix(vec3(1.),vec3(.871,.876,.957),density);
    float g=hash(gl_FragCoord.xy+fract(t)*111.)+hash(gl_FragCoord.yx+t*371.)-1.;
    frag=vec4(col+g*.019,1.);
}
