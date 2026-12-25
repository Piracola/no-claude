#version 330
in vec3 P,N,U,L,B;
flat in float kind,tag;
in float trim;
uniform vec3 eye;
uniform sampler2D lightMap,engraving,grainTex,bounce,trace;
uniform vec2 res;
uniform float t,pass,part,route,lift,beat,crossing;
uniform sampler2D screenTex,stepsTex;
uniform float memory,refined;
out vec4 frag;
const vec3 gold=vec3(.95,.475,.136), ice=vec3(.168,.726,.925), linen=vec3(.96,.824,.58);
const vec3 sun=vec3(-.52,1.,-.73);
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float noise2(vec2 a){return textureLod(grainTex,a/512.,0.).x;}
float hash(vec2 p){vec3 x=fract(vec3(p.xyx)*.1031);x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}
float arc(float x,float w){return 1.-smoothstep(w,w+max(.00012,fwidth(x)),abs(x));}
float panel(vec2 p,vec2 b){return max(abs(p.x)-b.x,abs(p.y)-b.y);}
float stamp(vec2 p,float row){
    if(max(abs(p.x),abs(p.y))>1.)return 0.;
    return texture(engraving,vec2(p.x*.5+.5,(p.y*.5+.5+row)/13.)).a;
}
float shade(vec3 pt,vec3 n){
    vec3 l=normalize(sun),r=normalize(cross(vec3(0,1,0),l)),u=cross(l,r);
    pt+=n*.007;
    vec3 p=vec3(dot(pt,r)/24.,dot(pt,u)/24.,-dot(pt,l)/56.)+.5;
    if(max(abs(p.x-.5),abs(p.y-.5))>.497)return 1.;
    float a=0.;
    for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
        float z=textureLod(lightMap,p.xy+vec2(i,j)*.000427,0.).x;
        a+=smoothstep(-.00036,.00018,z-p.z+.00027);
    }
    return a*.04;
}
vec3 strips(vec3 d,float rough){
    // Large diffusers and a row of long lightboxes, reflected by the stone.
    float x=atan(d.x,d.z), y=d.y;
    vec3 h=vec3(.14,.184,.24)*(.11+.7*sat(y));
    float a=rough*.27;
    h+=vec3(1.,.651,.302)*2.1*exp(-abs(d.z-.064)*7.)*smoothstep(-.1,.32,y);
    h+=vec3(.78,.926,1.)*(1.-smoothstep(.16,.23+a,abs(x-1.69)))*2.1*smoothstep(-.14,.4,y);
    h+=vec3(.09,.52,.74)*(1.-smoothstep(.25,.59+a,abs(x-.79)))*.61*smoothstep(-.66,.5,y);
    h+=vec3(1.,.65,.28)*(1.-smoothstep(.15,.23+a,abs(x+2.11)))*2.51*smoothstep(-.38,.33,y);
    h+=linen*exp(-abs(y-.36)*12.)*smoothstep(.73,.97,cos(13.*x+.6))*1.47;
    h+=ice*1.35*exp(-abs(y-.53)*25.)*smoothstep(-.6,.42,d.x);
    h+=vec3(1.,.86,.6)*1.19*pow(sat(y),8.);
    return h;
}
float marble(vec2 q){
    float k=noise2(q*1.3)+.42*noise2(q*4.5)+.13*noise2(q*12.)+.05*noise2(q*26.)+.014*noise2(q*62.);
    return .82+.19*k-.36*exp(-abs(k-.845)*71.)-.115*exp(-abs(k-.81)*34.);
}
vec3 wires(vec2 coord,vec3 light,float seed){
    vec2 p=coord;
    float k=abs(p.y);
    p.y+=sign(p.y)*.21*min(.87,max(0.,abs(p.x)-.23));
    float id=floor(p.y*18.);
    float n=hash(vec2(id,seed));
    float x=abs(p.x)+n*.48;
    float v=abs(fract(p.y*18.)-.5);
    float body=arc(v,.075);
    float lane=pow(.5+.5*cos(5.67*x-t*3.31+n*21.),14.);
    return light*body*(.25+lane*2.75)*step(.28,n)*smoothstep(.027,.0,fwidth(p.y));
}
void main(){
    if(pass==1.){frag=vec4(gl_FragCoord.z);return;}
    if(pass==2.&&(P.y<.006||kind==1.||kind==2.||kind==14.))discard;
    bool man=kind>=20. && kind<25.;
    bool tile=kind==1.||kind==2.||kind==14.;
    vec3 n=normalize(N);
    vec3 v=eye-P;
    if(pass==2.)v.y=-eye.y-P.y;
    float dist=length(v);v/=dist;
    vec3 geom=normalize(cross(dFdx(P),dFdy(P)));
    if(!man)n=geom*sign(dot(geom,n)+.000001);
    if(dot(n,v)<0.)n=-n;
    vec2 q=vec2(L.x+L.z*.613,L.z-L.y*.784)+tag*.621;
    float g=noise2(q*164.)-.5;
    float fine=noise2(q*569.)-.5;
    float rim=pow(1.-max(dot(n,v),0.),3.);
    float gloss=.21;
    float metal=.49;
    vec3 base=vec3(.029,.043,.058);
    vec3 emit=vec3(0.);
    float contact=1.;
    vec3 accent=tag==1.?vec3(1.,.065,.015):tag==2.?vec3(.22,1.,.316):ice;
    if(tile){
        bool black=kind==2.;
        vec2 e=B.xz-abs(L.xz);
        float edge=min(e.x,e.y);
        float bevel=step(.992,abs(U.y));
        float inlay=arc(edge-.032,.0036)+.66*arc(edge-.048,.0019);
        base=(black?vec3(.021,.028,.039):vec3(.396,.35,.252))*marble(q);
        base=mix(vec3(.047,.042,.038),base,bevel);
        float border=max(inlay*bevel,arc(abs(abs(L.y)-.071),.009));
        base=mix(base,gold*.72,sat(border));metal=mix(.15,.75,border);
        gloss=black?.115:.23;
        if(kind==14. || (part==3. && route<0. && U.y<-.97)){
           vec2 a=P.xz;
           vec4 paths=texture(trace,fract((a+4.)/8.));
           base=vec3(.014,.032,.036)+paths.rrr*gold*.26;
           vec3 tint=mix(vec3(1.,.04,.01),vec3(.18,.97,.32),smoothstep(-2.,2.,a.x));
           emit=paths.g*tint*(.36+pow(sat(cos(3.*length(a)-t*5.)),16.)*3.)+wires(a,tint,1.);
           emit+=inlay*.102*gold;
           float d=length(a);
           emit+=tint*1.7*exp(-abs(d-2.55)*11.)*paths.r;
           vec2 junction=vec2(0.,2.10);
           vec2 delta=vec2(abs(a.x),a.y)-junction;
           vec2 leg=vec2(1.82,-1.39);
           float feed=min(delta.y>0.?abs(a.x):9.,length(delta-leg*sat(dot(delta,leg)/dot(leg,leg))));
           float arm=abs(abs(a.x)-1.826)+max(0.,a.y-.71)+max(0.,-.47-a.y);
           feed=min(feed,arm);
           emit+=vec3(.94,.827,.526)*(4.7*arc(feed,.029)+exp(-feed*12.)*.75);
           emit+=linen*4.1*exp(-length(a-junction)*10.);
           if(beat>=0. && beat<110.){
               float reach=-.51+6.1*smoothstep(103.2,109.2,beat);
               float progress=max(0.,2.1-a.y)+.55*abs(a.x);
               emit*=.09+.91*smoothstep(progress-.5,progress+.3,reach);
               emit+=linen*exp(-abs(progress-reach)*6.3)*exp(-feed*8.)*7.;
           }
           if(part==3. && route<0.){
               float spread=-route-1.;
               float travel=max(0.,2.1-a.y)+.51*abs(a.x);
               emit*=.23+.77*smoothstep(travel-.47,travel+.1,spread);
               emit+=linen*exp(-abs(travel-spread)*6.)*exp(-feed*7.)*6.;
           }
        }
        if(part==4. || beat>=119.){
           float halo=exp(-dot(P.xz,P.xz)*.15);
           base*=.31+.47*halo;
        }
        if((route>0. || ((part==4. || beat>=130.) && route<0.))&&bevel>.5){
           vec2 a=P.xz;
           if(beat>=0.)a.y-=6.;
           float curve=max(0.,min(1.42,1.91-abs(a.y)*.95));
           float diff=a.x-curve;
           float line=abs(diff);
           float r=arc(line,.014)*4.1+.5*arc(line-.076,.007)+.67*exp(-line*12.);
           if(route>0.)emit+=vec3(.095,.746,1.)*(r+.94*exp(-line*4.)*exp(-abs(a.y+1.)*5.))*route;
           else {
               float head=6.+route;
               float dotGlow=exp(-5.8*length(vec2(diff,a.y-head)));
               float trail=smoothstep(-.045,.035,a.y-head);
               emit+=vec3(.095,.746,1.)*r*trail+vec3(.61,.92,1.)*dotGlow*5.8;
           }
        }
        if(pass==0.&&abs(n.y)>.96&&P.y<.011&&P.y>-.011){
            vec2 uv=gl_FragCoord.xy/res;
            vec4 ref=textureLod(bounce,uv,1.+1.6*gloss);
            emit+=ref.rgb*(.106+.43*rim);
            contact*=1.-.27*ref.a;
        }
    /* TAKE_MATERIALS */
    }else if(man){
        base=(kind==20.?vec3(.77,.653,.46)*marble(q*1.6):vec3(.012,.019,.027));
        metal=.157;
        gloss=.106;
        if(trim>.46){base=gold*.92;metal=.86;gloss=.185;emit+=gold*.043;}
        contact*=.45+.55*smoothstep(0.,.19,U.y);
    }else if(kind==16.){
        base=vec3(.018,.025,.035);
        metal=.71;gloss=.132;
        if(U.y>.98){
            float edge=panel(U.xz,vec2(.921));
            emit=gold*arc(edge,.004)*.372;
            emit+=vec3(.22,.058,.013)*arc(edge+.046,.002);
            if(tag<4.) {
                float ink=stamp(vec2(U.x,U.z)*1.31,9.+tag);
                emit+=ink*(tag<2.?vec3(2.,.317,.054):linen*1.78);
            }
        }
    }else if(kind==3.){
        metal=.94; gloss=.205;base=gold*.697;
    }else if(kind==5.){
        base=vec3(.624,.012,.012);
        metal=.19;gloss=.26;
        emit=vec3(.17,.001,.0006);
        if(U.y>.99){
            float art=stamp(U.xz,0.);
            emit+=art*vec3(1.57,1.28,1.03);
            emit+=vec3(.77,.062,.014)*arc(panel(U.xz,vec2(.91,.84)),.0055);
            base*=.9+.156*noise2(q*91.);
        }
    }else if(kind==6.||kind==9.){
        emit=(kind==6.?vec3(1.,.014,.003):accent)*(2.68+.5*cos(tag+t));
        base=emit*.14;
    }else if(kind==7.||kind==8.){
        bool cuda=kind==8.;
        base=vec3(.024,.033,.027);metal=.64;
        if(U.z>.99){
            float label=stamp(vec2(U.x,-U.y)*(cuda?vec2(1.1,1.19):vec2(1.1,1.41)),cuda?2.:1.);
            base+=vec3(.023)*step(.71,fract(L.x*101.));
            emit+=label*(cuda?vec3(.56,1.25,.21):vec3(1.6,.085,.02));
        }
    }else if(kind==10.){
        vec2 a=U.xz;
        vec2 cell=floor((a+1.)*vec2(11.,18.));
        float k=hash(cell);
        float slot=step(.09,fract(a.x*11.))*step(.08,fract(a.y*18.));
        base=vec3(.022,.043,.059)+accent*slot*(.038+.116*k);
        metal=.75;
        if(U.y>.99){
            float edge=panel(a,vec2(.91));
            float printed=1.-smoothstep(.52,.72,abs(a.y));
            vec2 qp=a*vec2(.98,2.55);
            base*=1.-.879*printed;
            float label=stamp(qp,3.+tag);
            float code=stamp(qp-vec2(0,1.20),6.+tag);
            if(tag<3.)emit+=label*vec3(1.42,1.32,1.14)+code*mix(accent,linen,.59)*1.56;
            else {
                base+=slot*vec3(.04,.08,.09);
                emit+=accent*slot*pow(k,4.)*(.19+pow(sat(cos(t*2.+P.x*2.+P.z+cell.x*.18)),6.));
            }
            emit+=accent*(.82*arc(edge,.004)+.4*arc(edge+.027,.003)+.194*sq(k)*slot*(1.-printed));
        }
    }else if(kind==11.||kind==13.){
        vec2 a=L.xz;
        vec4 tr=texture(trace,fract(a/5.+.5));
        base=vec3(.011,.024,.033)+tr.rrr*gold*.164;
        if(kind==11.&&U.y>.98){
            vec3 tint=tag==3.?(part==2.?mix(vec3(1.,.082,.02),vec3(.161,1.,.316),smoothstep(-.9,.9,P.x)):ice):accent;
            emit+=tint*tr.g*(.245+3.*pow(sat(cos(length(a)*3.-t*4.)),12.));
            emit+=wires(a,tint,tag)*.79;
        }
        if(kind==13.)base*=.78;
    }else if(kind==12.){
        vec2 a=vec2((L.x+L.z)*6.,L.y*7.);
        float h=hash(floor(a)+tag*11.);
        float w=step(.77,h)*step(.36,fract(a.x))*step(.81,fract(a.y));
        base*=.74+.19*noise2(vec2(a.x*7.,tag));
        emit+=mix(vec3(.98,.51,.262),ice,step(0.,P.x))*w*h*h*.515;
    }
    base*=1.+.093*g+.063*fine;
    vec3 D=normalize(sun);
    vec3 r=reflect(-v,n);
    float shadow=shade(P,n);
    float nl=max(dot(n,D),0.);
    float mult=.22+.78*shadow;
    float NdotV=sat(dot(n,v));
    vec3 spec=mix(vec3(.047),base,metal);
    vec3 F=mix(spec,vec3(.92),rim*.97);
    vec3 diffuse=base*(1.-.67*metal);
    vec3 key=vec3(1.,.749,.503)*1.42;
    vec3 fill=vec3(.23,.611,.945)*1.29;
    float sky=max(n.y,0.);
    vec3 color=diffuse*(.097+.082*sky+key*nl*mult+.341*fill*max(0.,dot(n,normalize(vec3(1.,.67,.44)))));
    float specPow=exp2(11.-12.*gloss);
    color+=F*strips(r,gloss)*(.54+.36*mult);
    color+=F*key*mult*pow(sat(dot(r,D)),specPow)*6.2;
    color+=F*fill*pow(sat(dot(r,normalize(vec3(.54,.31,-.858)))),specPow*.72)*3.3;
    if(man){
        color+=rim*mix(gold,ice,smoothstep(-.3,.4,n.x))*.29;
        color+=vec3(.069,.035,.014)*smoothstep(.4,.95,-n.y);
    }
    if(lift>0.){
        // A cool strip on the camera side reveals the black king's turned neck.
        float softbox=pow(sat(dot(r,normalize(vec3(.89,.15,.42)))),11.);
        float flank=pow(sat(dot(n,normalize(vec3(.86,.26,.39)))),3.);
        vec3 strip=vec3(.53,.79,1.)*(softbox*.088+flank*.025);
        if(man)color+=lift*(strip+rim*mix(linen,ice,smoothstep(-.54,.54,n.x))*.134);
        if(kind==0.||kind==12.||kind==13.)color+=lift*strip*.225;
        if(kind==3.||kind==16.)color+=lift*(gold*.019+strip*.31);
        if(kind==10.||kind==11.||kind==14.){
            color+=lift*vec3(.004,.009,.013)*(.63+.37*nl);
            emit*=1.+lift*(kind==14.?.66:.29)/(1.+dot(emit,vec3(.5)));
        }
        if(kind==1.||kind==2.)color+=lift*vec3(.013,.019,.024)*(.3+.7*shadow);
        if(part==4.&&tile)color+=lift*vec3(.033,.037,.043)*(.4+.6*shadow);
        if(beat<0.&&part==3.&&t>45.75&&t<50.&&kind!=14.)color+=lift*rim*vec3(.024,.041,.054);
    }
    if(part==0.||part==4.){
        color+=vec3(1.,.016,.004)*exp(-length(P.xz*vec2(.78,1.3))*1.79)*.147;
    }
    if(part==4.)color*=.38;
    if((part==4. || beat>=130.) && route< -15. && kind!=5. && kind!=6.){
        float outLight=1.-smoothstep(15.,20.,-route);
        color*=outLight;
        emit*=outLight;
    }
    if(beat>=0.){
        if(kind==17.)color*=.025;
        if(kind==34.)color*=.107;
        if(kind==36.)color*=.31;
        if(kind==16.)color*=.57;
        if(kind==10.&&tag==0.&&beat>43.){
            float read=smoothstep(55.5,58.66,beat);
            emit*=read;
            float sweep=-1.29+2.62*smoothstep(66.,71.94,beat);
            float scan=exp(-abs(U.z-sweep)*17.);
            float cell=hash(floor(U.xz*vec2(13.,19.)));
            float ink=step(.06,fract(U.x*13.))*step(.09,fract(U.z*19.));
            emit+=ice*ink*pow(cell,2.)*(.21*(1.-read)+scan*1.85);
        }
        if(kind==30. || kind==31. || kind==35.)color*=.09;
        if(kind==12. && dist>7.)color*=.55;
        if(kind==8.){
            float on=smoothstep(35.92,36.,beat);
            emit*=on*(1.1+1.3*exp(-abs(beat-36.)*3.));
        }
        if(kind==16. && beat>=23. && tag<4.){
            float age=beat-23.-tag;
            if(age>=0.){
                emit*=1.+.74*exp(-age*5.);
                emit+=gold*.13*exp(-age*7.);
            }
        }
        if(beat<22. && tile)color*=.42;
        if(beat>4.1 && beat<12.&&kind!=17.&&kind!=6.){
            color*=1.-smoothstep(4.1,8.36,beat);
            emit*=1.-smoothstep(4.1,8.36,beat);
        }
        if(beat>116. && tile)color*=mix(1.,.39,smoothstep(117.,125.,beat));
        if(beat>53. && beat<89. && kind==11. && tag==3.)color*=.57;
        if(beat>120. && beat<130. && (kind==5. || kind==6.))color*=.77;
        if(beat>=100. && beat<104.){
            float energy=exp(-max(0.,beat-100.)*1.38);
            color+=energy*vec3(1.,.57,.21)*(.24+.86*rim)*exp(-length(P)*.31);
        }
        if(beat>142.&&kind!=5.&&kind!=6.){
            color*=1.-smoothstep(142.7,145.7,beat);
            emit*=1.-smoothstep(142.7,145.7,beat);
        }
    }
    if(crossing>.5){
        if(refined>.5){
            if(beat>=77. && beat<94.){
                float hold=smoothstep(77.,80.,beat)*(1.-smoothstep(91.48,94.,beat));
                vec2 pos=vec2(abs(P.x)-3.275,P.z+1.51);
                float zone=1.-smoothstep(1.79,2.05,max(abs(pos.x),abs(pos.y)));
                vec3 face=vec3(.013,.021,.03);
                if(kind==10.&&tag>0.&&tag<3.){
                    // Reserve the die for the two engraved names, without a duplicate label.
                    color=mix(color,face*.8,hold);
                    emit*=1.+.21*hold;
                }else if(kind!=41.||P.y<.115){
                    color=mix(color,face,hold*(.97-.66*zone));
                    emit*=1.-hold*(.98-.51*zone);
                }
            }
            if(kind==8.&&beat>36.){
                float flare=1.-smoothstep(.0,.21,abs(U.x+1.32-2.7*smoothstep(36.,38.2,beat)));
                emit+=flare*vec3(.9,1.,.46)*(.054+emit*.9);
            }
            if(kind==11.&&beat>51.&&beat<76.){
                float scan=exp(-24.*abs(fract((P.x+P.z*.7)*.14-.52*beat)-.5));
                emit+=vec3(.038,.63,1.)*scan*step(.95,U.y)*.73;
            }
            if(beat>=129.&&kind==5.){
                float stroke=exp(-abs(beat-130.98)*3.1);
                emit+=vec3(.92,.105,.019)*stroke*(.32+rim*1.3);
            }
        }
        if(kind==8.)color*=.51;
        if(kind==40.||kind==41.)color*=.36;
        if(kind==12.||kind==43.)color*=.52;
        if(kind==45.)color*=.52;
        if(kind==10.&&tag>2.)emit*=.15;
        if(kind==46.||kind==47.)color*=.24;
        if(kind==5.||kind==6.)color+=vec3(.15,.002,.001);
        if(kind==10.&&tag==2.&&beat>94.)emit*=.06+.94*smoothstep(107.6,108.,beat);
    }
    if(pass==2.){frag=vec4(color+emit,1.);return;}
    color=color*contact+emit;
    float fog=1.-exp(-max(0.,dist-(part==3.?10.:5.))*(kind==12.?.061:.022));
    vec3 mist=mix(vec3(.115,.048,.018),vec3(.009,.038,.052),smoothstep(-.35,.19,-v.x));
    float bright=pow(sat(dot(-v,normalize(vec3(-.23,.18,-1.)))),21.);
    mist+=vec3(.95,.595,.31)*1.36*bright;
    if(beat>=0.)mist*=.48+.24*smoothstep(31.,36.,beat);
    else if(part==3.&&t>45.74)mist*=.35;
    color=mix(color,mist*(part==4.?.27:1.),fog*.81);
    if(kind==12.)color*=.63;
    if(beat>=0. && kind==11. && tag==3.)color*=1.-.48*smoothstep(72.,78.,beat);
    if(beat>118. && beat<130. && kind==14.)color*=1.-smoothstep(121.,125.,beat);
    if(beat>=0. && beat>30. && kind==11.)color*=.21+.79*smoothstep(44.,50.,beat);
    if(beat>=0. && kind==10. && tag>=1. && tag<=2.){
        color*=.07+.93*smoothstep(76.31,79.,beat);
        if(beat>95.)color*=.15+.85*smoothstep(107.53,108.,beat);
    }
    if(beat<0.&&part==3.&&t>45.75&&t<49.1){
       float halo=pow(sat(dot(-v,normalize(vec3(.24,-.12,-.98)))),8.);
       color+=vec3(.41,.245,.09)*halo*smoothstep(11.,22.,dist);
    }
    if(kind==11. && part==2.)color*=.44+.10*lift;
    if(crossing>.5){
        if(kind==10.&&tag==1.&&beat>95.)color*=1.+4.*(1.-smoothstep(107.5,108.,beat));
        float haze=1.-exp(-max(0.,dist-5.5)*.031);
        float u=smoothstep(31.,35.,beat)*(1.-smoothstep(49.,56.,beat));
        float down=smoothstep(1.,10.,-P.y);
        vec3 smog=mix(vec3(.017,.063,.118),vec3(.055,.147,.135),u);
        float over=pow(sat(dot(-v,normalize(vec3(-.32,.25,-1.)))),14.);
        smog+=vec3(.79,.519,.227)*over;
        color=mix(color,smog*(.8+down*.61),sat(.88*haze+.76*down));
        if(kind==43.)color*=smoothstep(22.,26.,beat);
        if(kind==43.)color*=1.-.896*smoothstep(91.,95.,beat)*(1.-smoothstep(100.,104.,beat));
        if(beat>131.&&kind!=5.&&kind!=6.)color*=1.-smoothstep(143.3,145.8,beat);
    }
    frag=vec4(color,dist);
}
