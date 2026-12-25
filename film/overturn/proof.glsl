#version 330
uniform sampler2D field,grainTex;
uniform vec2 size;
uniform float focus,aperture,gain,t,glow,lift,beat,refined;
out vec4 frag;
vec3 tone(vec3 c){return pow(clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.),vec3(.493));}
float hash(vec2 v){return textureLod(grainTex,v/512.,0.).r;}
void main(){
    vec2 uv=gl_FragCoord.xy/size;
    vec2 p=(uv-.5)*size/min(size.x,size.y);
    uv.y=1.-uv.y;
    float depth=textureLod(field,uv,0.).a;
    float coc=clamp(abs(1.-focus/max(.1,depth))*aperture,0.,.021);
    float k=max(0.,log2(.21*min(size.x,size.y)*coc));
    vec3 a=textureLod(field,uv,k).rgb;
    vec3 c=a;
    float wt=1.;
    if(coc>.0004){
        for(int i=0;i<23;i++){
            float x=float(i)+.5;
            vec2 q=vec2(cos(2.39996*x),sin(2.39996*x))*sqrt(x/23.);
            vec4 e=textureLod(field,uv+q*min(size.x,size.y)/size*coc,k);
            float W=smoothstep(.56,.82,e.a/depth);
            c+=W*e.rgb;wt+=W;
        }
        c/=wt;
    }
    vec3 bloom=vec3(0.);
    for(int j=0;j<6;j++){
        float l=float(j)+3.;
        vec3 b=textureLod(field,uv,l).rgb;
        bloom+=max(b-vec3(.18),0.)*.037;
    }
    for(int j=0;j<4;j++){
        float f=float(j);
        vec2 st=p*(14.+f*9.)+vec2(.03*t,.06*t)*(1.+f);
        vec2 grid=floor(st);
        vec3 id=textureLod(grainTex,(grid+.5)*.001953125,0.).rgb;
        float r=length(fract(st)-.5-(id.rg-.5)*.78);
        float rad=.016+.025*id.x;
        float motes=beat<0.?1.:.24+.59*smoothstep(25.,36.,beat)-.32*smoothstep(46.,52.,beat);
        c+=vec3(.93,.571,.285)*smoothstep(.93,1.,id.b)*exp(-r/rad)*1.43*motes;
    }
    // Match the old print at zero. Give the toe and midtones room without
    // adding a veil to black, or driving the bright keys into clipping.
    if(beat>=0.){
        float age=beat-100.;
        if(age>=0. && age<3.1){
            float dist=length(p-vec2(0.,-.011));
            c+=vec3(1.,.61,.23)*exp(-dist*4.9-2.*age)*2.5;
            c+=vec3(1.,.84,.49)*exp(-abs(dist-age*1.64)*39.-age*3.3)*.42;
        }
        if(beat>=36. && beat<39.){
            c+=vec3(.43,1.,.18)*exp(-abs(p.y)*23.-(beat-36.)*4.)*.28;
        }
        if(beat>142.)c*=1.-smoothstep(142.3,145.,beat)*smoothstep(.05,.19,length(p));
    }
    vec3 hdr=(c+bloom*glow)*gain;
    float y=dot(hdr,vec3(.2126,.7152,.0722));
    vec3 x=tone(hdr*(1.+lift*.36/(1.+2.2*y)));
    x*=1.-(.48-.165*lift)*clamp(dot(p,p),0.,1.);
    x=max(vec3(0.),x-.039)*1.05;
    x=pow(x,vec3(1.075,1.042,1.008))+.009;
    x+=lift*.172*x*(1.-x);
    x+=.021*(hash(gl_FragCoord.xy+t)-.5);
    if(refined>.5&&beat>76.9&&beat<93.99){
        float hold=smoothstep(77.,80.,beat)*(1.-smoothstep(91.48,93.96,beat));
        vec2 q=vec2(abs(p.x)-.31,p.y+.125);
        float pool=1.-smoothstep(.177,.34,max(abs(q.x),abs(q.y)));
        vec3 studio=vec3(.031,.047,.067)+.067*pool;
        x=mix(x,studio,hold*(.987-.987*pool));
    }
    frag=vec4(x,1.);
}
