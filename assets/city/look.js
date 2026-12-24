/* How everything looks: the GLSL for walls, rooms behind windows, signs, wet
   roads, the river, paintwork, people, bulbs, sky, rain and the final print. */
(function (root) {
  'use strict';
  var HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp samplerCube;\n';
  // One block of numbers shared by every program, filled in once for each view.
  var FRAME = 'layout(std140)uniform Frame{mat4 uVP;vec4 uCam;vec4 uFog;vec4 uMap;vec4 uDyn;vec4 uAmb;vec4 uRes;vec4 uFwd;vec4 uRight;vec4 uUp;};\n';
  // uCam: place, seconds. uFog: colour, reach. uMap / uDyn: where the light maps lie. uAmb: night air, wetness. uRes: size, rain, 1 seen from above.
  var LIGHT = `
uniform sampler2D uNoise,uLight,uBeams;uniform samplerCube uEnv;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 onMap(vec2 p){return (p-uMap.xy)*uMap.zw;}
vec3 lamps(vec2 p){return textureLod(uLight,onMap(p),0.).rgb;}
vec3 air(vec2 p){return textureLod(uLight,onMap(p),5.).rgb;}
// Headlights and everything else that moves, from the little map around the taxi. Walls close by are held back so their colour stays.
vec3 beams(vec3 p,vec3 n){vec2 q=(p.xz+n.xz*.5-uDyn.xy)*uDyn.z,e=abs(q-.5);if(max(e.x,e.y)>.498)return vec3(0.);vec3 b=textureLod(uBeams,q,0.).rgb*exp(-max(p.y-.6,0.)*.32);return b/(1.+b.g*.7*(1.-abs(n.y)));}
// Bright and dark corners of one pixel are averaged by the chip. Squeezed first and let out again by the print, so the edge of a lit sign is smooth instead of a staircase.
vec3 seal(vec3 c){return c/(1.+uFwd.w*max(c.r,max(c.g,c.b)));}
vec3 haze(vec3 c,vec3 p){vec3 v=p-uCam.xyz;float d=length(v),f=1.-exp(-pow(d/uFog.w,1.5)),low=exp(-max(p.y,0.)*.04);vec3 a=uFog.rgb*(.5+.8*low)+air(mix(uCam.xz,p.xz,.55))*(.03+.09*low)*(1.-uRes.w);return seal(mix(c,a,clamp(f,0.,1.)));}
vec3 sheen(vec3 r,float l){return textureLod(uEnv,r,l).rgb;}
vec3 hue(float i){i=mod(floor(i),4.);return i<1.?vec3(1.,.20,.30):i<2.?vec3(1.,.62,.12):i<3.?vec3(.10,.90,.50):vec3(.22,.48,1.);}
`;
  var LEVEL = 'vec3 level(vec4 c){return c.rgb*c.a*c.a*8.;}\n';

  // Everything built by the plan: 36-byte corners, already standing where they belong.
  var V_CITY = HEAD + FRAME + LEVEL + `
layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;layout(location=2)in vec4 aN;layout(location=3)in vec4 aC;layout(location=4)in vec4 aL;layout(location=5)in vec4 aX;
out vec3 vP,vN,vC,vE;out vec2 vU;out float vA;flat out float vM;
#ifdef SOFT
out vec4 vX;
#else
flat out vec4 vX;
#endif
void main(){vec3 p=aP;
#ifdef WIND
float t=uCam.w;p.xz+=vec2(sin(t*1.3+p.x*.4+p.y*.7),cos(t*1.1+p.z*.5+p.y*.6))*.045*smoothstep(3.,9.,p.y);
if(aX.w>0.){vec3 d=normalize(p-uCam.xyz),r=normalize(vec3(d.z,0.,-d.x)+1e-4);p+=(r*(aX.y*2.-1.)+cross(d,r)*(aX.z*2.-1.))*aX.w*2.55;}
#endif
#ifdef CLOTH
if(aX.y>0.&&aX.z>.5)p+=aN.xyz*sin(uCam.w*1.9+aX.y*40.+p.x*1.3+p.z*1.3)*.07*(1.-aU.y+.2);
#endif
vP=p;vN=aN.xyz;vA=aN.w;vC=aC.rgb*aC.rgb;vM=floor(aC.a*255.+.5);vE=level(aL);vX=aX;vU=aU;gl_Position=uVP*vec4(p,1.);}`;
  var IN = '#ifdef SOFT\nin vec4 vX;\n#else\nflat in vec4 vX;\n#endif\nin vec3 vP,vN,vC,vE;in vec2 vU;in float vA;flat in float vM;out vec4 o;\n';

  /* ---------- plaster, brick, roofs ---------- */
  var F_WALL = HEAD + FRAME + LIGHT + IN + `
void main(){vec3 n=normalize(vN);float d=length(uCam.xyz-vP),seed=vX.x;vec2 u=vU;float fw=clamp(fwidth(u.x)*3.,0.,1.);
vec4 g1=texture(uNoise,u*vec2(.031,.047)+seed*7.3),g2=texture(uNoise,u*vec2(.23,.26)+seed*3.1),g3=texture(uNoise,u*vec2(1.1,1.3));vec3 a=vC;
vec2 bk=u*vec2(4.2,13.);bk.x+=.5*mod(floor(bk.y),2.);float mort=smoothstep(.02,.08,fract(bk.x))*smoothstep(.04,.16,fract(bk.y));float tone=h1(floor(bk));vec3 brick=vec3(.23,.075,.042)*(.55+.75*tone)*mix(mort*.82+.18,.85,fw);
if(vM==1.){a=brick*(vC/vec3(.52,.20,.13))*1.15;a*=.72+.5*g1.r;}
else if(vM==2.){a=vC*(.55+.8*g1.r)*(.7+.6*g2.g);a=mix(a,a*.45,smoothstep(.55,.7,g1.g));}
else{
// Three coats: brick, old limewash, the last paint. Each has flaked off somewhere.
float wear=vX.y,drip=texture(uNoise,vec2(u.x*.31+seed,u.y*.014)).g,flake=g1.g*.72+g2.b*.28,bare=smoothstep(.735,.75,flake+.04*wear),old=smoothstep(.62,.64,flake+.05*wear);
vec3 coat=mix(a,vec3(dot(a,vec3(.4,.4,.2)))*vec3(1.08,1.02,.90),.65);a*=.62+.52*g1.r;a=mix(a,coat*(.75+.4*g2.r),old*.7);a=mix(a,brick,bare);
float edge=smoothstep(.035,.0,abs(flake+.04*wear-.735))+.6*smoothstep(.02,.0,abs(flake+.05*wear-.625));a*=1.-.35*clamp(edge,0.,1.);
a*=.86+.28*g2.g;a*=1.-(.30+.38*wear)*smoothstep(.50,.80,drip);a=mix(a,a*vec3(.42,.50,.38),smoothstep(1.7,.1,u.y+g2.r*.9)*.8);a*=.9+.2*g3.r;}
vec3 em=vec3(0.);
if(vM==3.){ // the backs of houses: a few plain windows
vec2 w=vec2(u.x/3.1,(u.y-4.3)/3.45),c=floor(w),f=fract(w);float r=h1(c+floor(seed*250.));float win=smoothstep(.32,.34,f.x)*smoothstep(.68,.66,f.x)*smoothstep(.28,.30,f.y)*smoothstep(.72,.70,f.y)*step(4.3,u.y);a=mix(a,vec3(.01),win);em=win*step(.72,r)*mix(vec3(1.,.62,.30),vec3(.7,.9,1.),step(.93,r))*.42*(.6+.4*fract(r*17.));}
vec3 l=vE*(.72+.56*g2.a)+beams(vP,n)*(.55+.45*g3.g)+uAmb.rgb*(.7+.3*n.y)+air(vP.xz)*.10;
o=vec4(haze(a*l*vA+em,vP),1.);}`;

  /* ---------- windows, and the rooms behind them ----------
     A ray goes through the pane into a box the size of the room; the far wall
     is a painted picture, the sides are drawn here. */
  var F_GLASS = HEAD + FRAME + LIGHT + IN + `
uniform sampler2D uRooms;
vec4 room(vec2 p,vec3 d,vec3 s){d.z=max(d.z,.02);float tz=s.z/d.z,tx=((d.x>0.?s.x:0.)-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?s.y:0.)-p.y)/(abs(d.y)<1e-4?1e-4:d.y),t=min(tz,min(tx,ty));vec3 h=vec3(p,0.)+d*t;return t==tz?vec4(h.xy,h.z,0.):t==tx?vec4(h.z,h.y,h.z,1.):vec4(h.xz,h.z,d.y>0.?3.:2.);}
vec3 tile(float k,vec2 q,float l){q=clamp(q,vec2(.008,.012),vec2(.992,.988));vec3 c=textureLod(uRooms,vec2(mod(k,4.)+q.x,floor(k/4.)+1.-q.y)*vec2(.25,1./6.),l).rgb;return c*c;}
// Eight people who mind shops, waist up: who, where on them (0 to 1 across 64 cm and up from 90 cm to 1.80 m), how small. The dark round them is where the shop shows.
vec4 keep(float who,vec2 m,float l){if(m.x<.01||m.x>.99||m.y<.01||m.y>.99)return vec4(0.);vec3 c=textureLod(uRooms,vec2((who+m.x)*.125,(6.-m.y)/6.),l).rgb;c*=c;return vec4(c,smoothstep(.0012,.0052,max(c.r,max(c.g,c.b))));}
void main(){vec3 n=normalize(vN),v=vP-uCam.xyz;float dist=length(v);vec3 rd=v/dist,d=vec3(dot(rd.xz,vec2(-n.z,n.x)),rd.y,-dot(rd.xz,n.xz));float seed=vX.x,w=vX.y*12.,h=vX.z*12.,px=fwidth(vU.x);vec2 u=vU;float lod=log2(max(px/.0105,1.))+.2;
vec3 r=reflect(rd,n);float fr=pow(1.-clamp(abs(dot(rd,n)),0.,1.),4.);vec3 env=sheen(r,1.5),c=vec3(0.);float glaze=1.;
if(vM>=16.){ // a shop: shelves behind, a counter, somebody minding it
float k=vM-16.,D=3.3+seed*.9;vec3 S=vec3(w,h+.12,D);vec4 b=room(u,d,S);float deep=exp(-abs(b.z-1.7)*.34),lit=.40+.60*deep;vec3 tone=k==4.?vec3(.82,.95,1.):k==8.?vec3(1.,.42,.40):k==5.||k==6.||k==16.?vec3(.92,.97,1.):vec3(1.,.86,.66);
if(b.w<.5)c=tile(k,b.xy/S.xy,lod+.3);
else if(b.w<1.5){c=tile(k,vec2(abs(fract(b.x/S.z*.42+.29)*2.-1.),b.y/S.y),lod+.8)*.62;}
else if(b.w<2.5){vec2 t=b.xy*2.2;float j=max(smoothstep(.95,.99,fract(t.x)),smoothstep(.95,.99,fract(t.y)));c=mix(vec3(.17,.14,.12),vec3(.09,.08,.075),mod(floor(t.x)+floor(t.y),2.))*(1.-.5*j)+tile(k,vec2(b.x/S.x,.18),4.)*.20;}
else{float tube=smoothstep(.09,.05,abs(b.y-1.55))*step(abs(b.x-w*.5),w*.32);c=vec3(.13)+tube*vec3(5.);if(k==8.||k==3.)c=vec3(.05,.03,.03)+vec3(2.6,1.7,.8)*smoothstep(.12,.05,length(vec2(fract(b.x/1.3)-.5,(fract(b.y/1.3)-.5))*1.3));}
c*=lit*tone;
if(k!=3.&&k!=13.&&k!=8.){ // counter and keeper
vec2 q=u+d.xy/max(d.z,.05)*1.35;float L=.35,R=w-1.35,front=step(q.y,.92)*step(L,q.x)*step(q.x,R);vec2 g=u+d.xy/max(d.z,.05)*1.95;float who=floor(seed*7.99),mx=L+.5+(R-L-1.)*fract(seed*13.7);if(b.z>1.95){vec4 p=keep(who,vec2((g.x-mx)/.64+.5,(g.y-.90)/.90),log2(max(px*(1.+1.95/dist)/.0030,1.)));c=mix(c,p.rgb*tone*1.45,p.a);}
if(b.z>1.35&&front>0.){float ct=k==0.||k==9.?0.:k==1.||k==6.?1.:k==7.||k==11.?3.:2.,y=q.y/.92;c=tile(14.+floor(ct*.5),vec2(fract((q.x-L)/2.4),(y+1.-mod(ct,2.))*.5),log2(max(px*(1.+1.35/dist)/.0055,1.)))*tone*(.50+.34*y)*(.8+.2*smoothstep(0.,.5,min(q.x-L,R-q.x)));c+=env*.05*step(.30,y);}}
else{ // diners: heads and shoulders at the tables
for(float i=0.;i<2.;i++){float z=.9+i*1.1;vec2 g=u+d.xy/max(d.z,.05)*z;float cell=floor(g.x/1.15);float f=(fract(g.x/1.15)-.5)*1.15;float r1=h1(vec2(cell+i*7.,seed*91.));if(b.z>z&&r1>.28&&g.x>0.&&g.x<w){if(g.y>.70){vec4 p=keep(mod(floor(seed*7.99)+cell*3.+i*5.,8.),vec2(f/.64+.5,(g.y-.48)/.90),log2(max(px*(1.+z/dist)/.0030,1.)));c=mix(c,p.rgb*tone*.95,p.a);}if(g.y<.74&&abs(f)<.5&&g.y>.30)c=g.y>.70?tone*.42:mix(vec3(.20,.022,.028),vec3(.42,.38,.32),step(.5,fract(f*9.))*step(.5,fract(g.y*9.))*.8+.1)*tone*(.25+.75*smoothstep(.30,.70,g.y))*(.75+.25*sin(f*60.));}}}
c*=mix(.92,1.25,smoothstep(4.,16.,dist));
if(vX.w>.5){float mul=smoothstep(.045,.035,abs(fract(u.x/(w/3.)+.5)-.5)*(w/3.));c=mix(c,vec3(.03)*vE,max(mul,smoothstep(.05,.04,h-u.y)));c=c*.92+env*(.05+.6*fr);}else c+=env*.02;
o=vec4(haze(c,vP),1.);return;}
vec3 wood=(vE+beams(vP,n)+uAmb.rgb)*vec3(.10,.085,.07);float bar=0.;
if(vM==0.){ // home
float s1=fract(seed*31.7),s2=fract(seed*57.3),s3=fract(seed*91.1);vec3 S=vec3(w+1.5,2.95,3.0);vec2 p=u+vec2(.75*(.4+1.2*s1),h>2.4?.1:.72);vec4 b=room(p,d,S);vec3 wall=mix(mix(vec3(.50,.62,.52),vec3(.66,.44,.36),s2),vec3(.42,.52,.66),step(.72,s1)*.8);vec3 lamp=s3>.86?vec3(.62,.86,1.):s3>.62?vec3(.92,1.,.90):vec3(1.,.70,.38);
if(b.w<.5)c=tile(11.+step(.5,s1),b.xy/S.xy,lod+.3)*mix(vec3(1.),wall*1.8,.45);else if(b.w<1.5)c=wall*wall*(.6+.25*texture(uNoise,b.xy*.3).r)*(.75+.25*step(.9,b.y));else if(b.w<2.5)c=vec3(.11,.045,.03);else{c=vec3(.42);float a=atan(b.x-S.x*.5,b.y-1.5)+uCam.w*7.;float q=length(vec2(b.x-S.x*.5,b.y-1.5));c*=1.-.6*step(.5,s2)*step(q,.62)*smoothstep(.35,.55,abs(sin(a*1.5)));}
float fall=.35+.65*exp(-abs(b.z-1.6)*.35);float tv=step(.90,s2);lamp=mix(lamp,vec3(.35,.55,1.)*(.55+.45*texture(uNoise,vec2(uCam.w*.27,seed)).r),tv);c*=lamp*fall*(.42+.55*s3);
// Curtains, half drawn; some have flowers on them.
float cw=.16+.22*s1,x=u.x/w,k=step(x,cw)+step(1.-cw*.8,x);vec3 cloth=hue(seed*61.);cloth=mix(cloth*cloth,vec3(.6),.35)*(.65+.35*sin(u.x*42.+sin(u.y*2.)))*.32*lamp;c=mix(c,cloth*(.7+.5*step(.5,texture(uNoise,u*.9).g)*step(.5,s3)),min(k,1.)*.94);
bar=smoothstep(.028+px,.022,abs(u.x-w*.5))+smoothstep(.024+px,.018,abs(u.y-h*.62));}
else if(vM==2.){ // office: rows of tubes, somebody still at it; or the stair glass of an art deco front
if(vX.w>.2){float g=step(.10,fract(u.x*4.))*step(.10,fract(u.y*4.));float fl=floor(u.y/3.45);c=mix(vec3(.02,.035,.03),mix(vec3(.55,.95,.70),vec3(1.,.72,.36),step(.5,seed))*(.30+.25*texture(uNoise,floor(u*4.)*.13).r)*(.5+.5*smoothstep(.0,.6,fract(u.y/3.45))),g);}
else{vec3 S=vec3(7.,2.6,6.);vec2 p=vec2(mod(u.x+seed*3.,7.),u.y+.5);vec4 b=room(p,d,S);c=b.w<.5?tile(10.,b.xy/S.xy,lod+.6):b.w<1.5?vec3(.24,.26,.24):b.w<2.5?vec3(.07,.075,.08):vec3(.30)+vec3(6.)*smoothstep(.10,.06,abs(fract(b.y/1.6)-.5))*step(fract(b.x/1.6),.75);c*=vec3(.80,.97,.92)*.62*(.5+.5*exp(-b.z*.10));float bl=step(h*(.55+.4*fract(seed*37.+floor(u.x/1.3)*.37)),u.y);c=mix(c,vec3(.30,.33,.30)*(.6+.4*step(.4,fract(u.y*16.)))*.6,bl*.85);}}
else{c=vec3(.006,.008,.010);bar=smoothstep(.028+px,.022,abs(u.x-w*.5))+smoothstep(.024+px,.018,abs(u.y-h*.62));}
c=mix(c,wood,min(bar,1.));c=c*.9+env*(vM==3.?.16:.05)*(1.-min(bar,1.))+env*.55*fr;o=vec4(haze(c,vP),1.);}`;

  /* ---------- signs, posters, ironwork ---------- */
  var F_SHEET = HEAD + FRAME + LIGHT + IN + `
uniform sampler2D uSheet;
void main(){vec4 t=texture(uSheet,vU);if(vX.z>.5){float w=fwidth(t.a);t.a=clamp((t.a-.45)/max(w,.12)+.5,0.,1.);if(t.a<.12)discard;}else t.a=1.;
vec3 s=t.rgb*t.rgb*vC;float g=vX.x;vec3 n=normalize(vN);if(dot(n,uCam.xyz-vP)<0.)n=-n;
float f=vX.y>0.&&vX.z<.5?step(.10,fract(sin(floor(uCam.w*11.)+vX.y*77.)*43.7))*(.8+.2*sin(uCam.w*50.)):1.;
vec3 c=s*(vE+beams(vP,n)+uAmb.rgb+air(vP.xz)*.12)*mix(1.,.5,g);
c+=s*mix(1.45,.55,smoothstep(.10,.75,dot(s,vec3(.3,.6,.1))))*1.55*g*f;o=vec4(haze(c,vP),t.a);}`;

  /* ---------- everything plain ---------- */
  var F_THING = HEAD + FRAME + LIGHT + IN + `
void main(){vec3 n=normalize(vN),v=uCam.xyz-vP;float d=length(v);v/=d;if(dot(n,v)<0.)n=-n;vec3 a=vC;
if(vM==3.){float k=vX.x*4.2*(.72+.28*abs(dot(n,v)));o=vec4(haze(a*k,vP),1.);return;}
vec4 g=texture(uNoise,vec2(vP.x+vP.z*.7,vP.y+vP.z*.2)*.31);float shine=.02;
if(vM==1.){float s=step(.5,fract(vU.x*1.6));a=mix(a,vec3(.62,.58,.48),s*step(.001,vX.x));a*=.75+.5*g.r;a*=.92+.08*sin(vU.x*30.);}
else if(vM==2.){shine=.35;}
else if(vM==4.){shine=.10;a*=.8+.4*g.g;}
else if(vM==5.){a*=.88+.18*g.r;shine=.03;if(abs(n.y)<.4){vec2 cs=vec2(dot(vP.xz,vec2(-n.z,n.x))/1.34,vP.y/.61);cs.x+=.5*mod(floor(cs.y),2.);vec2 cw=fwidth(cs)*1.2+.012,ce=min(fract(cs),1.-fract(cs));float jn=max(smoothstep(cw.y,0.,ce.y),smoothstep(cw.x,0.,ce.x)*step(.997,max(abs(n.x),abs(n.z))));a*=(1.-.17*jn*smoothstep(.45,.10,cw.y))*(.975+.05*h1(floor(cs)))*(1.-.26*smoothstep(.50,.80,texture(uNoise,vec2(cs.x*.21,vP.y*.017)).g));}}
else a*=.74+.52*g.r;
vec3 hl=beams(vP,n);if(vM==5.)hl/=1.+hl.g*1.6;vec3 l=vE+hl+uAmb.rgb*(.65+.35*n.y)+air(vP.xz)*.12;float fr=pow(1.-max(dot(n,v),0.),4.);
vec3 c=a*l*vA+sheen(reflect(-v,n),3.)*(shine+.22*fr*step(.3,n.y)*uAmb.w)*vA;
if(vM==4.){float w=.5+.5*sin(vP.x*.045-uCam.w*.5);vec3 k=mix(mix(vec3(.42,.10,1.),vec3(.08,.34,1.),w),vec3(1.,.20,.42),smoothstep(.55,1.,.5+.5*sin(vP.x*.021+uCam.w*.31)));float up=.35+.65*exp(-abs(vP.y-9.)*.06);c+=a*k*up*(.55+.45*abs(n.z))*.85*(.75+.5*g.b)*vX.x;}
o=vec4(haze(c,vP),1.);}`;

  /* ---------- leaves ---------- */
  var F_LEAF = HEAD + FRAME + LIGHT + IN + `
float lf(vec2 g,float s,inout float id){vec2 c=floor(g);float h=h1(c+s),b=fract(h*57.31);vec2 f=fract(g)-.5-(vec2(b,fract(h*131.7))-.5)*.42;float a=h*6.283,p=cos(a),q=sin(a);f=vec2(f.x*p-f.y*q,f.x*q+f.y*p);float k=.40-length(vec2(f.x,f.y*(2.0+abs(f.x)*2.2)));if(k>0.)id=b;return k;}
void main(){float e=length(vX.yz-.5)*2.;float l=texture(uNoise,vU*1.15).r*.72+texture(uNoise,vU*3.1).g*.28,m=l-(.30+.46*e*e);vec2 g=vU*46.;float fw=max(length(dFdx(g)),length(dFdy(g))),id=.5,k=m;
// Close to, every leaf; further off, the clumps they make.
if(fw<.62&&m>-.10){float n=max(lf(g,3.,id),max(lf(g*1.13+vec2(.37,.61),9.,id),lf(mat2(.8,.6,-.6,.8)*g*.93+.2,17.,id)));k=mix(min(n,m*3.+.10),m,smoothstep(.36,.62,fw));}
if(vM==1.){float s=vU.x*7.-vU.y*1.5,y=vU.y,z=smoothstep(.25,.9,fwidth(s));k=max(mix(.40-.34*y*y-abs(fract(s)-.5),.30-.5*y,z),.07-y);id=.4+.4*h1(vec2(floor(s),vX.x*90.));l=.5;}
float w=fwidth(k)+.02,t=clamp(k/w+.5,0.,1.);if(t<.15)discard;vec3 n=normalize(vN);
vec3 a=mix(vec3(.020,.052,.014),vec3(.115,.190,.036),clamp(smoothstep(.30,.80,l)*.55+(id-.5)*.75+.12,0.,1.));a=mix(a,vec3(.19,.16,.03),step(.93,id)*.6);vec3 c=a*vA*(vE*2.5+air(vP.xz)*.62+beams(vP,n)+uAmb.rgb*1.5+vec3(.052,.070,.100)*max(n.y,0.));o=vec4(haze(c,vP),t);}`;

  /* ---------- the ground, soaked ---------- */
  var F_GROUND = HEAD + FRAME + LIGHT + IN + `
uniform sampler2D uMirror,uSoft,uLong;
void main(){vec2 q=vP.xz;vec3 V=uCam.xyz-vP;float d=length(V),k=vM,T=uCam.w;V/=d;vec2 qr=vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8);
vec4 n1=texture(uNoise,qr*.071),n2=texture(uNoise,q*.31+vec2(0.,T*.012*uRes.z)),n3=texture(uNoise,qr*.021),n4=texture(uNoise,q*.83);
bool tar=k<1.5||k==4.||k==7.;float wet=uAmb.w,puddle=smoothstep(.44,.66,n3.r*.62+n1.g*.38),rough=mix(1.,.08,puddle*wet),gloss=1.,moon=0.;vec3 a;
if(tar){a=vec3(.031,.031,.035)*(.55+.9*n2.r)*(.82+.40*n4.r);
vec2 pc=floor(qr*vec2(.21,.13));float pt=step(.76,h1(pc+3.));vec2 pf=fract(qr*vec2(.21,.13));float pe=smoothstep(.0,.03,min(min(pf.x,1.-pf.x),min(pf.y,1.-pf.y)));a*=1.-.34*pt*pe;rough=mix(rough,.85,.4*pt*pe);
float crack=smoothstep(.020,.0,abs(n1.b-.5))*step(.45,n3.g)*smoothstep(55.,15.,d);a*=1.-.7*crack;
float ln=0.,wear=smoothstep(.28,.62,n2.g*.8+.3*n1.r);
if(k==0.){float x=vU.x,ax=abs(x),hw=vX.x*16.,s=vU.y,w=max(fwidth(x)*.9,.012);if(vX.y<.5){float dash=step(fract(s/6.),.45),half_=hw*.5;ln=smoothstep(.065+w,.065,abs(ax-half_))*dash*step(6.,hw);ln=max(ln,hw>6.6?smoothstep(.055+w,.055,abs(ax-.13)):smoothstep(.06+w,.06,ax)*step(fract(s/4.),.5));ln=max(ln,smoothstep(.05+w,.05,abs(ax-hw+.42))*.75);}
vec2 mh=vec2(ax-hw*.62,mod(s+hw*3.,41.)-20.);float mr=length(mh);if(mr<.40){a=vec3(.045)*(.6+.7*step(.5,fract((mh.x+mh.y)*8.))*step(mr,.34));rough=.4;ln=0.;}}
if(k==4.){float w=fwidth(vU.x);ln=smoothstep(.0,w+.01,.25-abs(fract(vU.x)-.5))*1.1;}
a=mix(a,vec3(.48,.46,.41),clamp(ln*wear,0.,1.)*.9);gloss=1.-.5*clamp(ln*wear,0.,1.);if(k==7.){a=vec3(.16,.15,.14);rough=.10;gloss=1.15;}}
else if(k==2.){vec2 t=q*2.5,w=fwidth(t)*1.1;t.x+=.5*mod(floor(t.y),2.);vec2 e=fract(t);e=min(e,1.-e);float j=max(smoothstep(.024+w.x,.018,e.x),smoothstep(.032+w.y,.024,e.y)),r=h1(floor(t));a=mix(vec3(.105,.095,.090),vec3(.135,.055,.040),step(.62,r))*(.65+.6*r)*(.6+.7*n2.r)*(1.-.55*j*smoothstep(50.,12.,d));a=mix(a,vec3(.05),smoothstep(.62,.72,n1.r)*.5);rough=.62-.35*puddle;gloss=.50;}
else if(k==3.){float blade=texture(uNoise,q*vec2(2.7,2.1)).g;a=mix(vec3(.028,.070,.020),vec3(.082,.112,.034),n1.r)*(.40+1.05*n2.g)*mix(1.,.35+1.3*blade,smoothstep(34.,8.,d));a=mix(a,vec3(.092,.070,.044),smoothstep(.60,.74,n3.g*.6+n1.b*.4)*.85);rough=1.;gloss=.03+.80*smoothstep(.72,.82,n3.r*.62+n1.g*.38);moon=.55+.9*n3.g;}
else if(k==5.){vec2 t=q*vec2(3.2,6.4),w=fwidth(t)*1.1;t.x+=.5*mod(floor(t.y),2.);vec2 e=fract(t);e=min(e,1.-e);float j=max(smoothstep(.026+w.x,.018,e.x),smoothstep(.052+w.y,.038,e.y));a=vec3(.17,.075,.045)*(.55+.7*h1(floor(t)))*(1.-.6*j*smoothstep(40.,10.,d))*(.6+.7*n2.r);rough=.6-.4*puddle;gloss=.50;}
else if(k==6.){float x=fract(vU.x/2.4),w=fwidth(vU.x/2.4)+.002,s=smoothstep(.5-w,.5+w,x)*smoothstep(1.,1.-2.*w,x)+smoothstep(w,0.,x)*.5;a=mix(vec3(.035,.12,.40),vec3(.62,.63,.62),s)*(.50+.65*n1.r)*(.7+.5*n4.g);rough=.8;gloss=.35;}
else if(k==9.){a=mix(vec3(.100,.080,.048),vec3(.046,.092,.028),smoothstep(.32,.62,n1.r+.15*n2.g))*(.6+.7*n2.g)*(.9+.2*step(.5,fract(vU.x/7.34)));moon=1.;vec2 h=vec2(22.,15.);vec2 e=abs(vU);float w=.06+fwidth(vU.x),ln=0.;ln=max(ln,step(e.x,h.x-.5)*smoothstep(w,.05,abs(e.y-h.y+.6)));ln=max(ln,step(e.y,h.y-.5)*smoothstep(w,.05,abs(e.x-h.x+.6)));ln=max(ln,smoothstep(w,.05,e.x)*step(e.y,h.y-.6));ln=max(ln,smoothstep(w,.05,abs(length(vU)-4.)));ln=max(ln,step(e.y,6.5)*step(h.x-6.,e.x)*0.+smoothstep(w,.05,abs(e.x-h.x+5.5))*step(e.y,6.));ln=max(ln,smoothstep(w,.05,abs(e.y-6.))*step(h.x-5.5,e.x)*step(e.x,h.x-.6));a=mix(a,vec3(.50),ln*.7*smoothstep(.2,.6,n2.r+.2));gloss=.08;}
else if(k==10.){a=vec3(.006,.010,.014);rough=.05;gloss=1.5;}
else{a=vec3(.05,.042,.034)*(.5+n2.r);gloss=.3;}
vec3 n=normalize(vN);vec3 l=lamps(q)*(k==6.&&n.y<.5?.7:1.)+beams(vP,vec3(0.,1.,0.))+uAmb.rgb+moon*(vec3(.070,.092,.128)+air(q)*.6);vec3 c=a*l*vA;
if(uRes.w<.5){
// The street upside down, pushed about by ripples and dragged towards you where the road is rough.
vec2 uv=gl_FragCoord.xy/uRes.xy;float near=1./(1.+d*.045);vec2 rip=(n2.rg-.5)*vec2(.026,.075)*(rough*.8+.12)*(near+.12)+(n1.rg-.5)*vec2(.010,.03)*near;
if(uRes.z>.01&&d<24.){vec2 g=q*1.15,ic=floor(g);float h=h1(ic),t=fract(T*1.25+h);vec2 pc=fract(g)-.5-(vec2(h,fract(h*7.))-.5)*.4;float r=length(pc),ring=sin((r-t*.45)*48.)*smoothstep(.09,.0,abs(r-t*.45))*(1.-t)*uRes.z;rip+=normalize(pc+.001)*ring*.012*(.35+puddle);}
// uSoft and uLong are the same picture drawn out downwards beforehand, a little and a lot (see smear), so four looks are enough and there is no grain.
float drag=mix(.030,.25,rough)*(.35+near),far=smoothstep(.05,.13,drag);vec2 at=uv+rip*vec2(mix(1.,.34,far),1.);vec3 r=vec3(0.);
if(far<1.)r=(min(textureLod(uMirror,at,0.).rgb,vec3(3.5))+textureLod(uSoft,at-vec2(0.,drag*.15),0.).rgb*1.6)/2.6;
if(far>0.){vec3 s=textureLod(uLong,at+vec2(0.,drag*.24),0.).rgb*.9+textureLod(uLong,at,0.).rgb+textureLod(uLong,at-vec2(0.,drag*.25),0.).rgb*.7+textureLod(uLong,at-vec2(0.,drag*.52),0.).rgb*.42;r=mix(r,s/3.02,far);}
if(tar)r*=mix(1.,.60+.80*n4.g,smoothstep(26.,5.,d)*(1.-puddle*.7));
float fr=pow(1.-max(V.y,0.),4.),gl=mix(.10,.95,fr)*mix(.60,1.15,puddle)*gloss*wet;c=c*(1.-.32*min(gl,1.))+r*gl*1.2;
}else c=c*2.2;
o=vec4(haze(c,vP),1.);}`;

  /* ---------- the Hooghly ---------- */
  var V_FLAT = HEAD + FRAME + 'layout(location=0)in vec3 aP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1.);}';
  var F_WATER = HEAD + FRAME + LIGHT + `in vec3 vP;out vec4 o;uniform sampler2D uSoft,uLong;
void main(){vec2 q=vP.xz;vec3 V=uCam.xyz-vP;float d=length(V),T=uCam.w;V/=d;vec4 a=texture(uNoise,q*.035+vec2(.006,.011)*T),b=texture(uNoise,q*.11-vec2(.012,.004)*T),e=texture(uNoise,q*.41+vec2(.02,-.017)*T);
vec2 w=(a.rg-.5)*1.1+(b.rg-.5)*.7+(e.rg-.5)*.35*smoothstep(90.,10.,d);vec3 n=normalize(vec3(w.x*.35,1.,w.y*.35));float fr=.05+.95*pow(1.-max(dot(n,V),0.),4.);vec3 c=vec3(.006,.011,.016)+uFog.rgb*.25;
if(uRes.w<.5){vec2 uv=gl_FragCoord.xy/uRes.xy;float near=1./(1.+d*.02);vec2 at=clamp(uv+w*vec2(.03,.10)*(.3+near),vec2(.002),vec2(.998));vec3 r=(textureLod(uSoft,at+vec2(0.,.03),0.).rgb+textureLod(uLong,at-vec2(0.,.02),0.).rgb*1.6+textureLod(uLong,at-vec2(0.,.08),0.).rgb)/3.6;c+=r*fr*1.15;}
c+=lamps(clamp(q,vec2(-300.,-190.),vec2(-150.,170.)))*.02;float moon=pow(max(dot(reflect(-V,n),normalize(vec3(-.42,.36,.83))),0.),180.);c+=vec3(.9,.9,.8)*moon*.7;o=vec4(haze(c,vP),1.);}`;

  /* ---------- gates of lights ----------
     The shape of each picture is a distance field; the bulbs are drawn here, so they stay round at any size. */
  var V_PANEL = HEAD + FRAME + 'layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;layout(location=2)in vec4 aX;layout(location=3)in vec2 aF;out vec3 vP;out vec2 vU;flat out vec4 vX;void main(){vP=aP;vU=aU;vX=aX;gl_Position=dot(uCam.xz-aP.xz,aF)>0.?uVP*vec4(aP,1.):vec4(2.,2.,2.,1.);}';
  // aU: bulbs across and up. aX: picture (x, y, w, h) on the panel sheet, in bulbs.
  var F_PANEL = HEAD + FRAME + LIGHT + `in vec3 vP;in vec2 vU;flat in vec4 vX;out vec4 o;uniform sampler2D uPanels;uniform vec4 uShow;
void main(){vec2 g=floor(vU),f=fract(vU)-.5;ivec2 at=ivec2(vX.xy+vec2(g.x,vX.w-1.-g.y));vec4 t=texelFetch(uPanels,at,0);if(t.a<.02&&t.r+t.g+t.b<.01){if(uShow.z<=0.)discard;o=vec4(haze(vec3(.004),vP),uShow.z);return;}float px=fwidth(vU.x),T=uCam.w;
float bulb=smoothstep(.40,.16,length(f))*1.5+.22*smoothstep(.62,.1,length(f));bulb=mix(bulb,.62,smoothstep(.22,.55,px));
float ph=t.a,run=1.;if(ph>.98)run=1.;else run=.28+.95*pow(.5+.5*sin(ph*50.-T*4.2),2.);run*=.90+.10*sin(T*8.+dot(g,vec2(1.7,2.9)));
float on=uShow.x<1.?smoothstep(0.,.05,uShow.x*1.15-(g.x/vX.z*.8+.12*h1(g))):1.;vec3 c=t.rgb*t.rgb;float back=1.-smoothstep(.40,.46,max(abs(f.x),abs(f.y)))*.4;
o=vec4(haze(c*bulb*run*on*2.9*uShow.y+vec3(.007,.006,.012)*back,vP*vec3(1.,1.,1.)),1.);}`;

  /* ---------- the taxi and everyone else on wheels ---------- */
  var V_CAR = HEAD + FRAME + LEVEL + `
layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;layout(location=2)in vec4 aN;layout(location=3)in vec4 aC;layout(location=5)in vec4 aX;
layout(location=6)in vec4 iA;layout(location=7)in vec4 iB;layout(location=8)in vec4 iC;layout(location=9)in vec4 iD;layout(location=10)in vec4 iE;
// iA: place, heading. iB: pitch, roll, wheel turn, steering. iC: paint, brake lights. iD: headlights, whose number plate (0 is yours), lift, dirt. iE: size, how far it has melted away
out vec3 vP,vN,vC,vL,vT;out vec2 vU;out float vA;flat out float vM,vF;flat out vec4 vG;
void main(){vec3 p=aP,n=aN.xyz;if(iE.x>0.)p=vec3(p.x,p.y-.45,p.z)*iE.x+vec3(0.,.45,0.);
if(aX.w>.5){vec3 hub=vec3(aX.x*4.-2.,aX.y*2.,aX.z*20.-10.);p-=hub;float a=iB.z,c=cos(a),s=sin(a);p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);if(aX.w<.8){a=iB.w;c=cos(a);s=sin(a);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s);}p+=hub;p.y+=0.;}
else{float c=cos(iB.x),s=sin(iB.x);p.y-=.45;p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);c=cos(iB.y);s=sin(iB.y);p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c);n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);p.y+=.45+iD.z;}
float c=cos(iA.w),s=sin(iA.w);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s);p+=iA.xyz;vP=p;vN=n;vL=aP;vC=aC.rgb*aC.rgb;vM=floor(aC.a*255.+.5);vU=aU;vec2 pl=aU*2048.-vec2(1536.,164.);if(iD.y>0.&&pl.x>=0.&&pl.x<=508.&&pl.y>=0.&&pl.y<=72.)vU=(vec2(1860.,1542.+56.*iD.y)+vec2(mod(pl.x,256.)/252.,pl.y/72.)*vec2(186.,53.))/2048.;vA=aN.w;vF=iE.y;vT=iC.rgb;vG=vec4(iC.w,iD.x,iD.y,iD.w);gl_Position=uVP*vec4(p,1.);}`;
  // Materials: 0 plain, 1 painted body (picture and mask), 2 chrome, 3 glowing, 4 glass drawn on its own.
  var F_CAR = HEAD + FRAME + LIGHT + `
in vec3 vP,vN,vC,vL,vT;in vec2 vU;in float vA;flat in float vM,vF;flat in vec4 vG;out vec4 o;uniform sampler2D uPaint,uMask;uniform float uPass,uDoor;
// Where the back door on the left is cut out of the side, for when it stands open.
bool doorway(vec3 p){if(p.x>(p.y>1.15?-.42:-.68)||p.z>-.14||p.y<.365||p.y>1.49)return false;float k=p.y>1.02?-.905+.195*pow((p.y-1.02)/.47,3.):p.y>.80?-.94:-.94+.16*pow(min((.80-p.y)/.32,1.),1.6);return p.z>k-(p.x<-.815&&p.y>.84&&p.y<.89?.08:0.);}
void main(){if(uPass>2.5&&vL.z<.99||uDoor>.5&&doorway(vL))discard;if(vF>0.&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<vF)discard;vec3 n=normalize(vN),V=normalize(uCam.xyz-vP);float d=length(uCam.xyz-vP);if(dot(n,V)<0.&&vM!=1.)n=-n;
vec3 l0=lamps(vP.xz+n.xz*1.4),g=vec3(lamps(vP.xz+vec2(1.5,0.)).g-lamps(vP.xz-vec2(1.5,0.)).g,0.,lamps(vP.xz+vec2(0.,1.5)).g-lamps(vP.xz-vec2(0.,1.5)).g);float side=.80+.55*clamp(dot(n,g)/(length(g)+.02),-1.,1.)*min(length(g)*4.,1.);
vec3 l=(l0*.95+air(vP.xz)*.22)*(.38+.62*max(n.y*.7+.45,0.))*side+uAmb.rgb*(1.+.5*n.y)+beams(vP+n*.2,n)*.55+(.30+.70*step(.5,uPass))*vec3(.105,.096,.112)*(.62+.38*n.y);l/=1.+max(l.r,max(l.g,l.b))*.5;
if(vM==1.){vec2 u=vU,q=u*2048.;if(vG.z>0.){if(q.y>664.&&q.y<704.&&q.x>848.&&q.x<1080.)u.x=844./2048.;else if(q.y>752.&&q.y<814.&&(q.x>254.&&q.x<386.||q.x>440.&&q.x<496.))u.y=740./2048.;}   // only your taxi has the studio's name and a kite on its glass
vec3 t=texture(uPaint,u).rgb,m=texture(uMask,u).rgb;t*=t;bool glass=m.r>.5;if(uPass>1.5&&uPass<2.5&&!glass)discard;if(uPass>.5&&uPass<1.5&&glass)discard;
vec3 gn=cross(dFdx(vP),dFdy(vP));if(dot(gn,V)<0.)gn=-gn;if(uPass>.5&&uPass<1.5&&dot(gn,vN)<0.){o=vec4(haze(vec3(.13,.11,.085)*(l*.55+vec3(.006)),vP),1.);return;}
float dirt=texture(uNoise,vL.zy*vec2(.35,.5)+vL.x*.2).r;float chr=smoothstep(.55,.85,m.b);vec3 a=t*mix(vT,vec3(1.),max(m.g,max(smoothstep(.1,.25,m.b),m.r)));float low=smoothstep(.75,.25,vL.y)*(.5+.6*dirt)*vG.w;a=mix(a,vec3(.055,.045,.036),low*.7);
vec2 bq=vec2(abs(n.x)>.7?vL.z:vL.x,abs(n.y)>.75?vL.z:vL.y)*34.,bi=floor(bq);float bh=h1(bi);vec2 bo=fract(bq)-.5-(vec2(bh,fract(bh*7.3))-.5)*.5;float bl=length(bo),bz=.10+.22*fract(bh*13.),bead=step(bh,.40)*step(bl,bz)*smoothstep(12.,5.,d)*uAmb.w;vec3 nb=normalize(n+vec3(bo.x,bo.y,bo.x)*bead*2.);
vec3 r=reflect(-V,nb);float fr=pow(1.-max(dot(nb,V),0.),4.5);vec3 env=sheen(r,glass?.6:chr>.5?1.:1.4+1.6*low);
if(uPass>1.5&&uPass<2.5){vec3 c=env*(.10+.85*fr)+vec3(.004);o=vec4(haze(c,vP),.42+.5*fr);return;}
vec3 c=a*l*vA*(glass?.35:1.);c+=env*mix(.045+.62*fr,.10+.80*fr,m.r)*(1.-low*.7)*vA;c+=env*chr*.75;
float amber=step(.45,t.g/max(t.r,.01))*step(t.b,.12)*step(.4,t.r);c+=t*m.g*(t.r>t.g*2.2?vG.x:mix(vG.y,vG.y*.35,amb_(amber)))*3.4;o=vec4(haze(c,vP),1.);return;}
if(vM==4.){if(uPass<1.5&&uPass>.5)discard;vec3 r=reflect(-V,n);float fr=pow(1.-max(dot(n,V),0.),4.5);o=vec4(sheen(r,.5)*(.10+.85*fr),.35+.5*fr);return;}
if(uPass>1.5&&uPass<2.5)discard;
if(vM==2.){vec3 r=reflect(-V,n);float dirt=texture(uNoise,vL.xz*.7).g;o=vec4(haze(sheen(r,.8+1.2*dirt)*(1.-.74*smoothstep(-.02,.55,-r.y))*.80*vC*1.5*vA+vC*l*.22,vP),1.);return;}
if(vM==3.){o=vec4(haze(vC*3.6*vG.y,vP),1.);return;}
if(vM==5.){o=vec4(haze(vC*3.4*vG.x,vP),1.);return;}
vec3 c=vC*l*vA+sheen(reflect(-V,n),3.)*.03;o=vec4(haze(c,vP),1.);}`.replace('mix(vG.y,vG.y*.35,amb_(amber))', 'mix(vG.y,vG.y*.35,amber)');

  /* ---------- the cab, from the driver's seat ----------
     Everything is worked out in the taxi's own axes. Lamps in the street reach a spot only if the way to them goes out through
     a window, which is what makes patches of light slide over the dash and the arms as you drive. */
  var V_CAB = HEAD + FRAME + `
layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;layout(location=2)in vec4 aN;layout(location=3)in vec4 aC;layout(location=5)in vec4 aX;
// uCar: where the taxi stands and which way it points (cosine, sine). uFit: how much higher the roof is on tall screens, how far loose things move over, spare.
uniform mat4 uCab;uniform vec4 uCar,uFit;uniform vec3 uPiv[12],uRot[12];uniform float uDig[5];uniform sampler2D uLight;out vec3 vL,vN,vC,vE;out vec2 vU;out float vA;flat out float vM;
vec3 spin(vec3 p,vec3 k,float a){float c=cos(a),s=sin(a);return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);}
void main(){vec3 p=aP,n=aN.xyz;int part=int(aX.x*255.+.5),only=int(aX.w*255.+.5);if(only==(uFit.x>0.?1:2)){gl_Position=vec4(2.,2.,2.,1.);return;}vU=aU;if(part==11)vU.x+=uDig[int(aX.y*255.+.5)]*80./1024.;else if(part>0){vec3 r=uRot[part];float a=length(r);if(a>1e-4){r/=a;a*=aX.y;p=uPiv[part]+spin(p-uPiv[part],r,a);n=spin(n,r,a);}}
p.x+=aX.z*uFit.y;p.y+=uFit.x*(part==4?1.:smoothstep(1.2,1.5,p.y));vL=p;vN=n;vA=aN.w;vC=aC.rgb*aC.rgb;vM=floor(aC.a*255.+.5);vec2 w=uCar.xy+vec2(p.x*uCar.z+p.z*uCar.w,p.z*uCar.z-p.x*uCar.w);w=(w-uMap.xy)*uMap.zw;vE=textureLod(uLight,w,1.).rgb*.5+textureLod(uLight,w,4.).rgb*.5;gl_Position=uCab*vec4(p,1.);}`;
  var F_CAB = HEAD + FRAME + LIGHT + `
in vec3 vL,vN,vC,vE;in vec2 vU;in float vA;flat in float vM;out vec4 o;uniform sampler2D uDash,uRear,uPaint,uMirror;uniform vec3 uEye;uniform vec4 uCar,uFit,uLamp[3],uTint[3],uWarm;   // uFit.w: how high up the picture the horizon lies. uWarm: dials, radio, meter, wipers
vec3 abroad(vec3 d){return vec3(d.x*uCar.z+d.z*uCar.w,d.y,d.z*uCar.z-d.x*uCar.w);}
float slot(float v,float a,float b,float w){return smoothstep(a-w,a+w,v)*smoothstep(b+w,b-w,v);}
float through(vec3 p,vec3 l){if(abs(p.x)>.77)return 1.;float w=0.,H=.50+uFit.x,k=dot(vec2(.717,.696),l.yz);if(k>.03){float t=(1.428-dot(vec2(.717,.696),p.yz))/k;vec3 q=p+l*t;float v=(q.y-1.045)/H,e=.012+max(t,0.)*.05,s=mix(.700,.625,v);w=t>0.?slot(v,0.,1.,e*2.)*slot(q.x,-s,s,e):0.;}
if(abs(l.x)>.03){float t=(sign(l.x)*.715-p.x)/l.x;vec3 q=p+l*t;float v=clamp((q.y-1.03)/H,0.,1.),e=.012+max(t,0.)*.05;if(t>0.)w=max(w,slot(q.y,1.03,1.03+H,e)*slot(q.z,-1.,mix(.81,.43,v),e)*(1.-slot(q.z,-.42,-.30,e))*(1.-slot(q.z,.38,.44,e)*.6));}return w;}
void main(){vec3 n=normalize(vN),V=normalize(uEye-vL),a=vC;
if(vM==12.){vec3 d=-V,c=vec3(0.);float al=0.,t=6.28319/1.7;vec2 G=vec2(vL.x,vU.y*.718);   // the windscreen, in metres across the glass
float age=1.,fan=0.,rim=0.;for(float s=-1.;s<2.;s+=2.){vec2 q=G-vec2(s*.30,.0);float r=length(q),f=atan(q.y,-q.x)/1.80;if(r<.515&&r>.10&&f>.04&&f<1.){fan=1.;float up=acos(1.-2.*f)/6.28319,now=fract(uCam.w/1.7);age=min(age,min(fract(now-up),fract(now-1.+up)));}rim+=smoothstep(.012,.0,abs(r-.52))*step(0.,f)*step(f,1.);}
float film=texture(uNoise,G*vec2(.8,1.)).r*.55+texture(uNoise,G*vec2(7.,6.)).b*.45;film=film*(1.-.62*fan)+rim*.35;vec3 e=sheen(abroad(d),3.);c=e*film*.035;for(int i=0;i<3;i++){vec3 q=normalize(uLamp[i].xyz-uEye);c+=uTint[i].rgb*pow(max(dot(q,d),0.),18.)*film*.012;}
if(vU.y>.925){vec2 q=vec2(964.-clamp(vL.x*760.,-188.,188.),699.-(vU.y-.925)/.075*34.);vec3 s=texture(uPaint,q/2048.).rgb;s*=s;c=c*.2+s*(e*.45+vE*.07+.01);al=.90;}
// Every drop is a lens that stands the street on its head. That picture is there already: it is what the wet road shows.
else if(uRes.z>.02){vec2 at=gl_FragCoord.xy/uRes.xy;for(int k=0;k<2;k++){float z=k==0?44.:19.;vec2 w=G*vec2(z,z*.70);float col=floor(w.x);w.y+=k==0?0.:uCam.w*(.08+.40*h1(vec2(col,3.)))*(1.-fan*.6);vec2 id=floor(w),f=fract(w)-.5;float h=h1(id+float(k)*31.),since=fan>0.?age:1.,most=uRes.z*(k==0?.62:.42),grow=smoothstep(.03,.50,since-h/most*.30);
if(h<most&&grow>0.){vec2 q=f-(vec2(h1(id+7.),h1(id+13.))-.5)*.46;float R=(.12+.20*fract(h*17.))*(.5+.5*grow);if(k==1)q.y*=q.y>0.?.60:1.;float r=length(q)/R,m=smoothstep(1.,.66,r);if(m>0.){vec2 u=q/R;float low=.5-.5*u.y;vec2 v=vec2(at.x-u.x*.13,uFit.w-.012-low*low*.36),j=vec2(.011,.017);vec3 g=(texture(uMirror,v).rgb+texture(uMirror,v+j).rgb+texture(uMirror,v-j).rgb+texture(uMirror,v+vec2(j.x,-j.y)).rgb)*.25;
g=g*(.35+1.05*smoothstep(.10,.85,low))*(1.-.55*smoothstep(.55,1.,r))+e*(.05+.30*smoothstep(.55,.95,low)*smoothstep(1.,.6,r));c=mix(c,g,m);al=max(al,m*.86);}}}}
o=vec4(seal(c),al);return;}
if(dot(n,V)<0.)n=-n;float wear=texture(uNoise,vL.xz*1.3+vL.y*.9).g,shine=vM==11.?60.:vM==2.?90.:vM==9.?46.:vM==1.?22.:16.;vec3 r=reflect(-V,n);
vec3 l=vE*.15*(.34+.66*through(vL,normalize(n+vec3(0.,.25,.35))))+uAmb.rgb*.9,sp=vec3(0.);
for(int i=0;i<3;i++){vec3 d=normalize(uLamp[i].xyz-vL);float k=dot(n,d)*.88+.12;if(k<=0.)continue;float w=through(vL+n*.006,d);l+=uTint[i].rgb*w*k;sp+=uTint[i].rgb*w*pow(max(dot(n,normalize(d+V)),0.),shine);}
vec3 d=vec3(.34,1.005,.575)-vL;float q=dot(d,d);l+=vec3(1.,.60,.24)*uWarm.x*max(dot(n,d)/sqrt(q)*.6+.4,0.)*.0030/(q+.006);d=vec3(-.02+uFit.y,.925,.585)-vL;q=dot(d,d);l+=vec3(1.,.50,.14)*uWarm.y*max(dot(n,d)/sqrt(q)*.6+.4,0.)*.0022/(q+.004);d=(uFit.x>0.?vec3(.022,1.045,.56):vec3(.075,1.10,.69))-vL;q=dot(d,d);l+=vec3(1.,.09,.03)*uWarm.z*max(dot(n,d)/sqrt(q)*.6+.4,0.)*.0013/(q+.003);
float fr=pow(1.-max(dot(n,V),0.),4.);vec3 c;
if(vM==1.){float pore=texture(uNoise,vU*1.7).b;c=a*(l*1.12+vec3(.02,.006,.003)*l.r)*vA*(.86+.28*pore)+sp*.05*(.5+pore)+sheen(abroad(r),4.)*through(vL,r)*.05*fr;}
else if(vM==2.){c=a*(sheen(abroad(r),.7+1.2*wear)*(.10+.95*through(vL,r))+l*.30)+sp*1.6;}
else if(vM==3.)c=a*(.25+2.6*uWarm.x);
else if(vM==4.){vec3 t=texture(uDash,vU).rgb;t*=t;c=t*(l*1.25+vec3(.050,.040,.028)*uWarm.x);}
else if(vM==5.){vec3 t=texture(uDash,vU).rgb;t*=t;c=t*(1.5*uWarm.x+l*.4)+sp*.10+sheen(abroad(r),1.5)*through(vL,r)*.05;}
else if(vM==6.){vec3 t=texture(uDash,vU).rgb;c=t*t*2.6*uWarm.z;}
else if(vM==7.){c=textureLod(uRear,vec2(1.-vU.x,vU.y),0.).rgb*vC+sp*.02;}
else if(vM==8.){float w=texture(uNoise,vL.xy*vec2(9.,9.)+vL.z*7.).g;c=a*l*vA*(.70+.55*w)+a*fr*vE*.05;}
else if(vM==13.){c=a*(l*1.1+vE*.13+.012)*vA*(.55+.75*texture(uNoise,vN.xy*1.7+vU*2.).b);}   // petals and kite paper let light through
else if(vM==9.){float k=through(vL,r);c=a*(.72+.45*wear)*l*vA+sheen(abroad(r),2.2)*k*(.05+.5*fr)+sp*.35;}
else if(vM==10.){vec3 t=texture(uDash,vU).rgb;c=t*t*(.10+2.3*uWarm.y)+sp*.2+sheen(abroad(r),1.)*through(vL,r)*.04;}
else if(vM==11.){c=a*l*vA+sp*.40+sheen(abroad(r),1.6)*through(vL,r)*(.04+.5*fr);}
else c=a*l*vA*(.8+.4*wear)+sp*.05+sheen(abroad(r),3.5)*through(vL,r)*(.012+.16*fr);
o=vec4(seal(c),1.);}`;

  /* ---------- people ----------
     Instanced. Each limb turns about its own joint. Eyes, hairlines, buttons, checks and saree borders are drawn
     per pixel from where a spot lies on the body before it moves, in metres, so they are sharp at any distance. */
  var V_WALK = HEAD + FRAME + `
layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;layout(location=2)in vec4 aN;layout(location=3)in vec4 aC;layout(location=5)in vec4 aX;
layout(location=6)in vec4 iA;layout(location=7)in vec4 iB;layout(location=8)in vec4 iC;layout(location=9)in vec4 iD;layout(location=10)in vec4 iE;
// iA: place, heading. iB: height; step, plus 8 times what they look like; length of step, or under zero how far they have sat down; arms up, or under zero how far they lean in.
// iC: shirt. iD: legs. iE: skin. The last of each three together: a second cloth.
uniform sampler2D uLight;out vec3 vP,vN,vE,vO;out vec2 vU;out float vA;flat out vec3 vCa,vCb,vCs,vCd,vC;flat out float vM,vKit,vSeed;
void swing(inout vec3 p,inout vec3 n,vec2 j,float a){float c=cos(a),s=sin(a);p.yz-=j;p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c)+j;n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}
void spin(inout vec3 p,inout vec3 n,float a){float c=cos(a),s=sin(a);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s);}
void main(){vec3 p=aP,n=aN.xyz;float part=floor(aX.x*255.+.5),kit=floor(iB.y/8.),ph=iB.y-kit*8.,st=sin(ph),amp=max(iB.z,0.),sit=max(-iB.z,0.),up=max(iB.w,0.),lean=max(-iB.w,0.),t=uCam.w;vec2 j=vec2(aX.y*2.,aX.z*2.);
vO=aP;vU=aU;vA=aN.w;vCa=iC.rgb;vCb=iD.rgb;vCs=iE.rgb;vCd=vec3(iC.w,iD.w,iE.w);vC=aC.rgb*aC.rgb;vM=floor(aC.a*255.+.5);vKit=kit+(iB.x<.8?2048.:0.);vSeed=fract(dot(iC.rgb,vec3(17.3,31.7,47.1))+dot(iE.rgb,vec3(91.,53.,29.))+dot(iD.rgb,vec3(61.,13.,37.)));
bool lit=part==10.;if(lit)part=4.;bool upper=part==0.||part==3.||part==4.||part==8.||part==9.;if(sit>.97&&!upper){gl_Position=vec4(2.,2.,2.,1.);return;}   // the car hides their legs
float idle=(1.-min(amp*4.,1.))*(1.-min(sit*2.,1.)),wrap=mod(floor(kit/64.),2.),phone=step(.05,idle)*(1.-step(.05,up+sit+lean))*(1.-wrap)*step(.78,fract(vSeed*29.3))*step(.8,iB.x);if(lit&&phone<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
if(part==9.)p.xz+=vec2(sin(t*1.1+iA.x),cos(t*.8+iA.z))*.07*(p.y-.9);
if((part==0.||part==8.)&&aP.y>1.46){   // no two heads alike: broad or narrow, long or short, the jaw, the nose, how much hair there is on top
vec4 d=fract(vSeed*vec4(11.3,23.7,5.9,37.1));float hd=smoothstep(1.50,1.56,aP.y),jaw=hd*smoothstep(1.615,1.525,aP.y),ns=exp(-dot((aP-vec3(0.,1.598,.097))/vec3(.015,.024,.018),(aP-vec3(0.,1.598,.097))/vec3(.015,.024,.018)));
p.x*=1.+hd*mix(-.045,.115,d.x)+jaw*mix(-.09,.17,d.y)+ns*mix(-.10,.40,d.z);p.z+=ns*mix(-.003,.010,d.w)+jaw*step(.03,aP.z)*mix(-.006,.007,d.x);p.y+=hd*(aP.y-1.605)*mix(-.095,.040,d.z);
p.y+=max(aP.y-1.700,0.)*mix(-.30,.34,d.w);}
if(part==3.||part==4.){float e=smoothstep(1.165,1.065,aP.y),q=part==3.?-st:st;p.x-=sign(aP.x)*.034*smoothstep(1.38,1.10,aP.y)*(1.-wrap);
swing(p,n,vec2(1.112,-.020),-e*(1.-min(sit+lean,1.))*(1.-up)*(.20+.34*amp*max(.25-q,0.)+(part==4.?1.32*phone:0.)));}   // elbows, and now and then somebody with a phone in the hand
if(iB.x<.8&&(part==8.||part==0.&&p.y<1.8)){float k=smoothstep(1.44,1.50,p.y);p.xz*=1.+.32*k;p.y+=max(p.y-1.46,0.)*.22;}   // children have bigger heads for their size
if(part==7.){p.z+=n.z*abs(st)*amp*max(.88-aP.y,0.)*j.x;p.x+=cos(ph)*.03*amp*max(.88-aP.y,0.);}
if(part==5.||part==6.)swing(p,n,vec2(.46,0.),max(0.,part==5.?-cos(ph):cos(ph))*.70*amp+1.35*sit);
if(part==1.||part==5.)swing(p,n,vec2(.86,0.),st*.43*amp-1.5*sit);if(part==2.||part==6.)swing(p,n,vec2(.86,0.),-st*.43*amp-1.5*sit);
if(part==3.||part==4.){float a=(part==3.?-st:st)*.38*amp*(1.-.75*wrap)+lean*.75;if(part==4.)a=mix(a,-2.7+.35*sin(ph),up*(1.-sit));swing(p,n,j,mix(a,-mix(.62,1.20,up),sit));}
if(upper&&part!=9.){float k=part==3.||part==4.?1.:smoothstep(.95,1.3,aP.y);spin(p,n,st*.10*amp*k);if(part==0.||part==8.)spin(p,n,(sin(t*.43+vSeed*40.)+.6*sin(t*.91+vSeed*17.))*(.10+.24*idle)*(1.-.7*up)*smoothstep(1.45,1.53,aP.y));swing(p,n,vec2(.90,0.),lean-.13*sit);}
p.x+=sin(t*.6+vSeed*20.)*.018*min(p.y,1.4)*idle;p*=iB.x;p.y+=abs(cos(ph))*.035*amp;spin(p,n,iA.w);p+=iA.xyz;vP=p;vN=n;vec2 q=(iA.xz-uMap.xy)*uMap.zw;vE=textureLod(uLight,q,0.).rgb*(1.-.35*min(sit,1.))+sit*vec3(.30,.225,.16);gl_Position=uVP*vec4(p,1.);}`;   // whoever sits in the taxi has the little lamp in the roof
  var F_WALK = HEAD + FRAME + LIGHT.replace('uLight,', '').replace('uniform sampler2D uNoise', 'uniform sampler2D uLight;uniform sampler2D uNoise') + `
in vec3 vP,vN,vE,vO;in vec2 vU;in float vA;flat in vec3 vCa,vCb,vCs,vCd,vC;flat in float vM,vKit,vSeed;out vec4 o;
float px;const vec3 ZARI=vec3(.60,.40,.07);
bool has(float b){return mod(floor(vKit/b),2.)>.5;}   // 4 moustache, 8 glasses, 16 grey, 32 a wool cap pulled down over the ears, 64 shawl, 128 a sleeveless sweater, 256 a full beard, 1024 nothing left on top, 2048 a child
float ink(float d){return clamp(.5-d/px,0.,1.);}   // how much of this pixel lies inside an edge, d metres outside it
float fuzz(vec2 p){return texture(uNoise,p).r;}
float dice(float k){return fract(vSeed*k);}
// Plain, checked or striped, by person.
vec3 woven(vec3 c,vec2 u,float s){if(s<.44)return c;vec3 d=dice(13.7)>.5?mix(c,vec3(.62,.59,.52),.8):c*.30;float w=.044+.034*dice(7.3),k=smoothstep(w*.6,w*.2,px);vec2 g=abs(fract(u/w)-.5)*w,l=clamp(.5-(g-w*.10)/px,0.,1.);return s<.74?mix(c,d,(l.x+l.y)*.40*k):mix(c,d,l.x*.65*k);}
vec3 face(bool her,inout float shine,inout float gloss){
vec3 q=vO-vec3(0.,1.6,0.),c=vCs;float X=abs(q.x),a=atan(X,q.z+.004),f=step(.02,q.z),e2,sx=sign(q.x),strand=fuzz(vec2(atan(q.x,q.z)*2.1,q.y*1.3+q.x*.7));vec3 mane=(has(16.)?vec3(.30,.29,.28):mix(vec3(.016,.012,.010),vec3(.034,.020,.012),dice(19.3)))*(.78+.44*strand);
c=mix(c,c*vec3(1.18,.88,.82),f*(.55*exp(-dot(vec2(X-.038,q.y+.014),vec2(X-.038,q.y+.014))*1100.)+.4*exp(-dot(vec2(X,q.y+.014),vec2(X,q.y+.014))*5000.)));
vec2 e=vec2(X-.0315,q.y-.0205);c*=1.-.30*f*exp(-dot(e*vec2(1.,1.5),e*vec2(1.,1.5))*2600.);
if(!her)c*=mix(vec3(1.),vec3(.72,.75,.80),mix(.15,.95,dice(12.1))*smoothstep(-.018,-.045,q.y)*smoothstep(.080,.060,X)*(.5+strand));
if(q.z>.02){float bt=fract(uCam.w*.21+dice(7.)),open=1.-smoothstep(0.,.006,bt)*(1.-smoothstep(.022,.030,bt)),h=max(mix(.0050,.0066,dice(21.7))*open,.0004),d=(length(e/vec2(.0140,h))-1.)*h,white=ink(d);
vec2 i=e-vec2(sx*.0020*sin(uCam.w*.6+vSeed*30.),.0004);c=mix(c,vec3(.50,.455,.41),white);c=mix(c,vec3(.028,.013,.008),ink(length(i)-.0064)*white);c+=vec3(.5)*ink(length(i-vec2(-.0016*sx,.0022))-.0011)*white*open;
c=mix(c,vec3(.012,.008,.007),.9*ink(max(abs(d)-(her?.0016:.0009),her?-1.:-e.y)));
vec2 b=vec2(X-.0305,q.y-mix(.0400,.0432,dice(33.7))+(X-.0305)*(X-.0305)*mix(6.,17.,dice(16.9))-(X-.0305)*mix(-.10,.14,dice(25.3)));c=mix(c,mane*.8,.85*ink(max(abs(b.x)-.0185,abs(b.y)-(her?.0019:mix(.0024,.0046,dice(27.1)))*(1.-.5*smoothstep(0.,.0185,b.x)))));
c=mix(c,c*.22,.8*ink(length(vec2(X-.0064,(q.y+.0212)*1.3))-.0026)*step(.082,q.z));
float full=mix(.80,1.28,dice(31.3)),my=q.y+.0512-X*X*mix(2.,7.,dice(14.7));vec3 lip=her?mix(vec3(.42,.035,.045),c,.25):c*vec3(.84,.52,.50);c=mix(c,lip,ink(max(X-.0235,abs(my-.0026)-.0050*full*(1.-X/.026))));c=mix(c,lip*1.1,ink(max(X-.0230,abs(my+.0048)-.0058*full*(1.-X*X*1700.))));c=mix(c,c*.20,.9*ink(max(X-.0225,abs(my)-.0008)));
if(has(16.)){float w=abs(X-.0165-(-q.y-.012)*.42)-.0008;c*=1.-.34*ink(w)*step(q.y,-.012)*step(-.054,q.y);for(float i=0.;i<3.;i++)c*=1.-.20*ink(abs(q.y-.0585-i*.0085+X*X*(1.5+i))-.0007)*step(X,.034);c*=1.-.22*ink(abs(length(e-vec2(0.,.004))-.0165)-.0010)*step(e.y,-.004);}
if(!her&&has(256.)){float w=(strand-.5)*.012;c=mix(c,mane*1.6,ink(max(q.y+.030-X*.55-w,-(q.y+.120))));c=mix(c,lip,ink(max(X-.0200,abs(my)-.0050)));}
if(!her&&has(4.))c=mix(c,mane*(has(256.)?1.6:.9),.94*ink(max(X-.0300,abs(q.y+.0372+X*X*9.)-(.0066-X*.14)-(strand-.5)*.002)));
if(her){c=mix(c,vec3(.50,.015,.03),ink(length(vec2(q.x,q.y-.0465))-.0043));c=mix(c,ZARI*1.4,ink(length(vec2(q.x-.0128,q.y+.0125))-.0013));}
if(has(8.)){vec2 g=vec2(X-.0318,q.y-.0190);float r=length(g*vec2(1.,1.12));c=mix(c,c*.86+vec3(.02),ink(r-.0205));c+=vE*.10*ink(abs(g.x*.7+g.y-.004)-.0018)*ink(r-.018);c=mix(c,vec3(.016,.012,.010),ink(min(abs(r-.0205)-.0013,max(X-.0125,abs(q.y-.0245)-.0012))));}
}else if(has(8.))c=mix(c,vec3(.016,.012,.010),ink(max(abs(q.y-.0235)-.0015,a-1.5)));
float line;if(her){line=.072-11.8*X*X;line=mix(line,-.054,smoothstep(1.45,1.95,a));}
else{float part=.24*(dice(4.3)>.5?1.:-1.);line=.0700+mix(-.006,.012,dice(18.7))+(has(16.)?.018:.011)*smoothstep(.20,.62,a)-.007*exp(-pow((q.x*9.-part*3.)/.35,2.));line=mix(line,-.006,smoothstep(.92,1.14,a));line=mix(line,.026,smoothstep(1.30,1.44,a));line=mix(line,-.058,smoothstep(1.72,2.04,a));line=mix(line,-.074,smoothstep(2.2,3.,a));}
float hair=clamp(.5+(q.y-line+(strand-.5)*(her?.0036:.0105))/max(px,her?.0026:.0040),0.,1.);if(q.y<-.10)hair=0.;
if(!her&&has(1024.)&&!has(32.)){float top=q.y-.058+.030*cos(a)+(strand-.5)*.014;hair*=1.-clamp(.5+top/max(px,.012),0.,1.);c=mix(c,c*1.12,clamp(top*40.,0.,1.));}   // some have none left on top
if(her&&q.z>-.045){float s=abs(q.x);hair*=1.-.75*ink(s-.0011);if(dice(3.1)<.6)mane=mix(mane,vec3(.46,.02,.02),ink(s-.0028)*step(.030,q.z));}
c=mix(c,mane,hair);shine=mix(22.,9.,hair);gloss=mix(.085,.020+.075*strand,hair);
if(has(32.)){float w=(length(vec2(q.x/.052,(q.y+.006)/.070))-1.)*.055,k=q.z<.01?1.:1.-ink(w);vec3 y=vCd*(.72+.28*sin(atan(q.x,q.z)*64.)*smoothstep(.004,.0012,px))*(1.-.35*ink(abs(w-.006)-.0025));c=mix(c,y,k);gloss*=1.-k;}
return c;}
void main(){vec3 n=normalize(vN),V=normalize(uCam.xyz-vP);px=max(length(fwidth(vO))*.62,.00012);float X=abs(vO.x),a=atan(vO.x,vO.z),h=0.,shine=20.,gloss=.03,ao=vA,s=dice(5.3);vec3 c=vC;bool front=vO.z>0.;
int m=int(vM);
if(m==16){bool on=vO.x<.2275;vec2 g=fract(vec2(vO.z*90.,vO.y*70.));o=vec4(haze(on?vec3(.62,.80,1.05)*(.75+.5*step(.35,fuzz(floor(vec2(vO.z*90.,vO.y*70.))*.13)))*1.5:vec3(.01),vP),1.);return;}
if(m==5||m==6)c=face(m==6,shine,gloss);
else if(m==3){c=vCs;gloss=.10;}
else if(m==7){float t=fuzz(vec2(a*2.4,vO.y*.8+vO.x));c=(has(16.)?vec3(.30,.29,.28):mix(vec3(.016,.012,.010),vec3(.034,.020,.012),dice(19.3)))*(.78+.44*t);gloss=.020+.080*t;shine=9.;h=.006*t;if(vO.z<-.128&&dice(9.7)<.6){float r=length(vO.xy-vec2(0.,1.612)),w=atan(vO.x,vO.y-1.612);c=mix(c,vec3(.74,.72,.62)*(.75+.25*sin(w*22.)),ink(abs(r-.034)-.0065-.0015*sin(w*22.)));}}
else if(m==4){float t=fuzz(vec2(a*.4+vO.x*2.,vO.y*.5));c=vCd*(.86+.28*t);h=.010*t+.003*sin(vO.x*190.+t*9.);}
else{   // cloth, and how it hangs
float t=fuzz(vec2(a*.30+vO.y*.35,vO.y*.44));h=.013*t;
if(m==1){c=woven(vCa,X>.135?vO.zy:vO.xy,s);if(front){c*=1.-.45*ink(abs(vO.x-.015)-.0008);c=mix(c,vec3(.60,.58,.52),.8*ink(length(vec2(vO.x,(fract((vO.y-.84)/.088)-.5)*.088))-.0052));vec2 k=abs(vec2(vO.x+.090,vO.y-1.270))-vec2(.046,.055);c*=1.-.40*ink(abs(max(k.x,k.y))-.0008);}h+=.007*sin(a*8.+t*7.)*smoothstep(1.02,.80,vO.y);
if(has(128.)){float d=max(front?(vO.y-1.215-X*2.05)*.44:vO.y-1.402,X-.150-.30*max(1.26-vO.y,0.));vec3 k=vCd*(.80+.20*(vO.y<.845?sin(a*90.):sin(vO.y*560.+sin(a*60.)*1.2))*smoothstep(.006,.0015,px));k=mix(k,k*.35,ink(abs(d+.012)-.0035));c=mix(c,k,ink(d));}}
else if(m==2){c=vCb;c*=1.+.25*ink(abs(X-.087)-.0010)*step(0.,vO.z);h+=.004*sin(vO.y*105.+vO.x*30.)*(exp(-pow((vO.y-.46)/.07,2.))+.8*smoothstep(.20,.08,vO.y));}
else if(m==9||m==14||m==15){c=vCa;if(s>.62)c=woven(c,vec2(a*.17,vO.y),.9);if(m==9){if(front){float d=max(X-.017,1.165-vO.y);c=mix(c,vCd,ink(d));c=mix(c,c*.35,ink(max(d,X+abs(fract(vO.y/.024)-.5)*.024-.0085)));}c=mix(c,vCd,ink(1.450-vO.y));c=mix(c,vCd,.8*ink(abs(vO.y-.524)-.008));c*=1.-.6*ink(max(abs(vO.z-.004)-.0015,vO.y-.74));h+=.010*sin(a*10.+t*6.)*smoothstep(.98,.60,vO.y);}}
else if(m==12){c=vCd;float neck=(front?1.366:1.352)+X*X*2.4;c=mix(c,ZARI,ink(abs(vO.y-neck+.003)-.0022));c=mix(c,vCs,1.-ink(vO.y-neck));if(front)c=mix(c,ZARI*1.5,ink(abs(length(vec2(vO.x,(vO.y-1.462)*.92))-.082)-.0014)*step(neck,vO.y));}
else if(m==8){bool skirt=vU.y>1.7;vec2 w=skirt?vec2(a*.18,vO.y):vU;c=vCa;float edge=skirt?.055:.028;vec3 trim=mix(vCd,ZARI,step(.75,dice(2.9)));
if(s<.62){float k=.082,r=floor(w.y/k);vec2 g=(fract(vec2(w.x/k+.5*mod(r,2.),w.y/k))-.5)*k;c=mix(c,trim,.85*ink(min(length(g*vec2(1.35,1.))-.0085,max(abs(g.x)-.0012,abs(g.y+.011)-.006)))*smoothstep(.03,.008,px));}else if(s>.82)c=woven(c,w,.6);
c=mix(c,vCd,ink(vU.x-edge));c=mix(c,ZARI,ink(min(abs(vU.x-edge+.006)-.0024,abs(vU.x-.008)-.0018)));if(!skirt){c=mix(c,mix(vCd,vCa,.2),ink(vU.y-.23));c=mix(c,ZARI,ink(max(vU.y-.225,abs(fract(vU.y/.055)-.5)*.055-.0075)));}
float pl=vO.x/(.42+.85*(1.03-vO.y));if(skirt){float k=front?smoothstep(.17,.09,abs(pl)):0.;h+=.013*abs(sin(pl*78.))*k*smoothstep(1.02,.9,vO.y)+.007*sin(a*7.+vO.y*13.)*(1.-k);}else h+=.006*abs(sin(vU.x*95.));gloss=.16;shine=9.;}
else if(m==11){c=vCd;if(s>.5)c=woven(c,vec2(a*.22,vO.y),.62);float d=vO.x-(vO.y-1.10)*.32-.02;c=mix(c,c*.42,ink(vU.x-.030));c=mix(c,c*2.2,ink(abs(vU.x-.040)-.004));if(front){c=mix(c,c*.42,ink(max(-d,d-.026)));c*=1.-.7*ink(abs(d)-.0016);}h+=.012*sin(a*6.+vO.y*9.+t*5.);}
if(m==10||m==13||m==14||m==15){   // sleeves end somewhere, and the arm goes on
float cut=m==13?1.185:m==15?1.030:m==14||dice(4.7)<.68?.888:1.168;if(m==10)c=woven(vCa,vec2(atan(vO.z+.01,X-.215)*.052,vO.y),s);if(m==13)c=vCd;h+=.006*sin(vO.y*88.+vO.z*30.)*exp(-pow((vO.y-1.12)/.09,2.));c*=1.-.5*ink(abs(vO.y-cut-.012)-.0010);if(m==13)c=mix(c,ZARI,ink(abs(vO.y-cut-.006)-.0035));
float bare=ink(vO.y-cut);vec3 k=vCs;if(m==13||m==15){if(dice(6.1)<.75){float y=vO.y;k=mix(k,vec3(.48,.02,.03),ink(min(abs(y-.902)-.0032,abs(y-.930)-.0032)));k=mix(k,vec3(.72,.70,.64),ink(abs(y-.916)-.0055));k=mix(k,ZARI*1.4,ink(abs(y-.940)-.0025));}}else if(vO.x<0.&&dice(8.3)<.5)k=mix(k,vec3(.02,.018,.018),ink(abs(vO.y-.906)-.0095));c=mix(c,k,bare);h*=1.-bare;gloss=mix(gloss,.10,bare);ao*=1.-.45*bare*smoothstep(cut-.03,cut,vO.y);}
}
if(h!=0.){float k=smoothstep(.022,.004,px);h*=k;vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);n=normalize(abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)+n*1e-9);}
if(dot(n,V)<-.25)n=-n;
vec3 g=vec3(lamps(vP.xz+vec2(2.,0.)).g-lamps(vP.xz-vec2(2.,0.)).g,0.,lamps(vP.xz+vec2(0.,2.)).g-lamps(vP.xz-vec2(0.,2.)).g);float gl=length(g),k=min(gl*3.,1.),side=.72+.75*clamp(dot(n,g)/(gl+.03),-1.,1.)*k;
vec3 l=(vE+air(vP.xz)*.25)*(.45+.55*max(n.y*.6+.5,0.))*max(side,.15)+uAmb.rgb*1.4+beams(vP,n)*.7;l/=1.+max(l.r,max(l.g,l.b))*.35;
vec3 H=normalize(normalize(vec3(g.x,gl*.55+.02,g.z))+V);float rim=pow(1.-max(dot(n,V),0.),3.);c=c*l*ao+(vE*.8+air(vP.xz)*.2)*gloss*pow(max(dot(n,H),0.),shine)*(.4+.6*k)+air(vP.xz)*rim*.16;o=vec4(haze(c,vP),1.);}`;

  /* ---------- points of light, shadows, rain, sky ---------- */
  var V_GLOW = HEAD + FRAME + `layout(location=0)in vec2 aQ;layout(location=1)in vec4 iP;layout(location=2)in vec4 iC;uniform vec2 uSize;out vec2 vQ;out vec3 vK;flat out float vH,vS;
void main(){vS=uFwd.w;vec3 p=iP.xyz,v=p-uCam.xyz;float z=dot(v,uFwd.xyz),d=max(z,.5),r=min(iP.w,d*.062+.02),big=max(r,d*uSize.x),dim=r*r/(big*big),halo=step(iC.a,-.5);float tw=iC.a>0.&&iC.a<1.5?.55+.45*sin(uCam.w*(2.+iC.a*7.)+iC.a*50.):1.;
vec3 w=p+(uRight.xyz*aQ.x+uUp.xyz*aQ.y)*big;vec4 c=uVP*vec4(w,1.);c.z-=(halo>.5?.6/max(c.w,1.):.0007*c.w)*1.;float f=exp(-pow(length(v)/(uFog.w*1.5),1.5));vK=iC.rgb*mix(dim,1.,.30)*tw*f*(halo>.5?smoothstep(2.5,6.,z):1.)*uSize.y;vQ=aQ;vH=halo;if(z<.4)c=vec4(2.,2.,2.,1.);gl_Position=c;}`;
  var F_GLOW = HEAD + 'in vec2 vQ;in vec3 vK;flat in float vH,vS;out vec4 o;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float e=1.-r,g=vH>.5?e*e*.5:e*e*e*.32+smoothstep(.13,.02,r)*1.5;vec3 c=vK*g;o=vec4(c/(1.+vS*max(c.r,max(c.g,c.b))),0.);}';
  var V_SHADE = HEAD + FRAME + 'layout(location=0)in vec2 aQ;layout(location=1)in vec4 iP;layout(location=2)in vec4 iC;out vec2 vQ;flat out float vK;void main(){vQ=aQ;vK=iC.z;float c=cos(iP.w),s=sin(iP.w);vec2 q=aQ*iC.xy;vec3 p=vec3(q.x*c+q.y*s+iP.x,iP.y+.022,q.y*c-q.x*s+iP.z);vec4 k=uVP*vec4(p,1.);k.z-=.0005*k.w;gl_Position=k;}';
  var F_SHADE = HEAD + 'in vec2 vQ;flat in float vK;out vec4 o;void main(){vec2 q=max(abs(vQ)-.42,0.)/.58;float a=clamp(1.-dot(q,q),0.,1.);o=vec4(0.,0.,0.,a*a*vK);}';
  var V_RAIN = HEAD + FRAME + 'layout(location=0)in vec2 aQ;layout(location=1)in vec4 iP;uniform vec3 uFall;out float vK;out vec3 vC;uniform sampler2D uLight;void main(){vec3 b=vec3(34.,18.,34.);vec3 p=mod(iP.xyz*b+vec3(0.,-uCam.w*(16.+3.*iP.w),0.)-uCam.xyz,b)-b*.5;p.y+=2.;vec3 w=uCam.xyz+p;vec3 e=w+uFall*(.8+.6*iP.w);vec4 a=uVP*vec4(w,1.),c=uVP*vec4(e,1.);if(a.w<.8||c.w<.8){gl_Position=vec4(2.);return;}vec2 s=vec2(uRes.x/uRes.y,1.),d=normalize((c.xy/c.w-a.xy/a.w)*s+1e-5);vec4 k=aQ.y<0.?a:c;k.xy+=vec2(-d.y/s.x,d.x)*aQ.x*.0011*k.w*(1.+3./k.w);vK=(aQ.y<0.?0.:1.)*smoothstep(17.,5.,length(p))*smoothstep(.8,3.,a.w);vC=textureLod(uLight,(w.xz-uMap.xy)*uMap.zw,2.).rgb*.20+uFog.rgb*.9+.012;gl_Position=k;}';
  var F_RAIN = HEAD + 'in float vK;in vec3 vC;out vec4 o;void main(){o=vec4(vC*vK,0.);}';
  var V_FULL = HEAD + 'layout(location=0)in vec2 aQ;out vec2 vQ;uniform float uZ;void main(){vQ=aQ;gl_Position=vec4(aQ,uZ,1.);}';
  var F_SKY = HEAD + FRAME + LIGHT + `in vec2 vQ;out vec4 o;uniform vec2 uTan;uniform vec4 uMoon;
void main(){vec3 r=normalize(uFwd.xyz+uRight.xyz*vQ.x*uTan.x+uUp.xyz*vQ.y*uTan.y);float h=r.y,az=atan(r.x,r.z);vec3 town=uFog.rgb*1.35;vec3 c=mix(town,vec3(.0052,.0060,.0165),smoothstep(-.02,.42,h));
vec2 k=r.xz/max(h+.12,.05);float cl=texture(uNoise,k*.050+uCam.w*.0012).r*.62+texture(uNoise,k*.16+uCam.w*.002).g*.38;float cloud=smoothstep(.50,.80,cl)*smoothstep(.02,.16,h);
float md=dot(r,uMoon.xyz);vec3 mr=normalize(cross(vec3(0.,1.,0.),uMoon.xyz)),mu=cross(uMoon.xyz,mr);vec2 m=vec2(dot(r,mr),dot(r,mu))/.021;float disc=smoothstep(1.02,.96,length(m))*step(0.,md);if(disc>0.){float z=sqrt(max(1.-dot(m,m),0.));float lit=smoothstep(-.06,.10,m.x*sin(uMoon.w)+z*-cos(uMoon.w));float sea=texture(uNoise,m*.16+.3).r;c+=disc*lit*vec3(1.,.95,.82)*(.62+.55*sea)*1.35*(1.-.55*cloud);}
c+=vec3(.75,.80,1.)*(pow(max(md,0.),900.)*.30+pow(max(md,0.),40.)*.020)*(.4+.6*abs(cos(uMoon.w*.5+1.5708)));
c+=cloud*(town*.75+vec3(.05,.055,.075)*pow(max(md,0.),6.));vec2 sg=vec2(az*90.,h*140.);float st=h1(floor(sg));vec2 sf=fract(sg)-.5;c+=step(.985,st)*smoothstep(.16,.0,length(sf))*smoothstep(.12,.4,h)*(1.-cloud)*.55*(.6+.4*sin(uCam.w*2.+st*90.));
// The rest of the city, a long way off.
float b=floor(az*24.),t=.012+.050*pow(h1(vec2(b,3.)),2.)+.018*h1(vec2(floor(az*8.),9.));if(h<t&&h>-.04){c=town*(.42+.55*smoothstep(t,0.,h));vec2 g=vec2(az*300.,h*330.);float l=h1(floor(g));vec2 f=abs(fract(g)-.5);c+=step(.925,l)*step(max(f.x,f.y),.33)*mix(vec3(1.,.6,.25),vec3(.5,.8,1.),step(.985,l))*.24;}
if(uRes.w>.5)c=uFog.rgb*.6;o=vec4(seal(c),1.);}`;

  /* ---------- light maps ---------- */
  var V_LAMP = HEAD + FRAME + 'layout(location=0)in vec2 aQ;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;layout(location=3)in vec4 iC;out vec2 vP;flat out vec4 vA,vB,vC;void main(){vA=iA;vB=iB;vC=iC;vP=iA.xz+aQ*iA.w;gl_Position=vec4((vP-uMap.xy)*uMap.zw*2.-1.,0.,1.);}';
  var F_LAMP = HEAD + 'in vec2 vP;flat in vec4 vA,vB,vC;out vec4 o;void main(){vec3 l=vec3(vA.x-vP.x,vA.y,vA.z-vP.y);float d2=dot(l,l),r2=vA.w*vA.w;if(d2>=r2)discard;float d=sqrt(d2),w=1.-d2*d2/(r2*r2);float k=(l.y/d*.80+.20)*w*w/(d2+vA.w*.5);if(vC.z>.5){float h=-(l.x*vC.x+l.z*vC.y)/d;k*=clamp(h*1.6+.12,0.,1.);}o=vec4(vB.rgb*k,0.);}';
  var V_FOOT = HEAD + FRAME + 'layout(location=0)in vec2 aQ;layout(location=1)in vec4 iA;out vec2 vP;flat out vec4 vA;void main(){vA=iA;vP=mix(iA.xy-1.8,iA.zw+1.8,aQ*.5+.5);gl_Position=vec4((vP-uMap.xy)*uMap.zw*2.-1.,0.,1.);}';
  var F_FOOT = HEAD + 'in vec2 vP;flat in vec4 vA;out vec4 o;void main(){vec2 q=max(max(vA.xy-vP,vP-vA.zw),0.);float d=length(q);float k=1.-.55*exp(-d*1.9);o=vec4(vec3(k),1.);}';
  // Moving light: x, z, heading, kind (0 headlamps, 1 round); length, width, spare; colour.
  var V_BEAM = HEAD + FRAME + 'layout(location=0)in vec2 aQ;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;layout(location=3)in vec4 iC;out vec2 vQ;flat out vec4 vB,vC;void main(){vB=vec4(iB.xy,iA.w,iB.z);vC=iC;vec2 q=iA.w>.5?aQ*iB.x:vec2(aQ.x*iB.y,(aQ.y*.5+.5)*iB.x);vQ=q;float c=cos(iA.z),s=sin(iA.z);vec2 p=vec2(q.x*c+q.y*s,q.y*c-q.x*s)+iA.xy;gl_Position=vec4((p-uDyn.xy)*uDyn.z*2.-1.,0.,1.);}';
  var F_BEAM = HEAD + 'in vec2 vQ;flat in vec4 vB,vC;out vec4 o;void main(){float k;if(vB.z>.5){float r=length(vQ)/vB.x;k=max(1.-r*r,0.);k*=k;}else{float z=vQ.y;k=0.;for(float s=-1.;s<2.;s+=2.){float w=(vQ.x-s*.58)/(z*.23+.30);k+=exp(-w*w*1.6);}k*=smoothstep(.0,3.5,z)*smoothstep(vB.x,vB.x*.35,z)/(1.+z*z*.0045);}o=vec4(vC.rgb*k,0.);}';

  /* ---------- the final print ---------- */
  var OPEN = 'vec3 open(vec3 e){return min(e/max(1.-uSeal*max(e.r,max(e.g,e.b)),.05),vec3(12.));}';
  // The reflection drawn out downwards: eight rows into one.
  var F_SMEAR = HEAD + 'in vec2 vQ;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;void main(){vec2 u=vQ*.5+.5;vec3 c=vec3(0.);float w=0.;for(float i=-3.5;i<4.;i++){float k=1.-abs(i)*.19;c+=min(textureLod(uT,u+vec2(0.,i*uPx.y),0.).rgb,vec3(3.5))*k;w+=k;}o=vec4(c/w,1.);}';
  var F_DOWN = HEAD + 'in vec2 vQ;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uCut,uSeal;' + OPEN + 'void main(){vec2 u=vQ*.5+.5;vec3 c=vec3(0.);for(float i=-1.;i<2.;i+=2.)for(float j=-1.;j<2.;j+=2.){vec3 s=min(open(textureLod(uT,u+vec2(i,j)*uPx,0.).rgb),vec3(7.));if(uCut>0.){float m=max(s.r,max(s.g,s.b));s*=smoothstep(uCut,uCut+.8,m)/(1.+m*.20);}c+=s;}o=vec4(c*.25,1.);}';
  var F_UP = HEAD + 'in vec2 vQ;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uK;void main(){vec2 u=vQ*.5+.5;vec3 c=textureLod(uT,u,0.).rgb*4.;c+=(textureLod(uT,u+uPx*vec2(1.,0.),0.).rgb+textureLod(uT,u-uPx*vec2(1.,0.),0.).rgb+textureLod(uT,u+uPx*vec2(0.,1.),0.).rgb+textureLod(uT,u-uPx*vec2(0.,1.),0.).rgb)*2.;c+=textureLod(uT,u+uPx,0.).rgb+textureLod(uT,u-uPx,0.).rgb+textureLod(uT,u+uPx*vec2(1.,-1.),0.).rgb+textureLod(uT,u+uPx*vec2(-1.,1.),0.).rgb;o=vec4(c/16.*uK,0.);}';
  var F_PRINT = HEAD + `in vec2 vQ;out vec4 o;uniform sampler2D uT,uB;uniform float uRush,uFade,uLift,uSeal;uniform vec2 uMid;uniform vec3 uFlash;
${OPEN}
vec3 film(vec3 x){x=max(x-.0006,0.);return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=vQ*.5+.5,d=u-uMid;float r2=dot(d,d);vec3 c;
if(uRush>.02){c=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);for(float i=0.;i<8.;i++){float k=1.-uRush*.05*(i+j)*.125*smoothstep(.03,.30,r2);c+=open(textureLod(uT,uMid+d*k,0.).rgb);}c*=.125;}else c=open(textureLod(uT,u,0.).rgb);
c+=textureLod(uB,u,0.).rgb*.34+uFlash*.02;float v=1.-.34*dot(vQ*vec2(.72,.80),vQ*vec2(.72,.80));c*=v;c*=uLift;float y=dot(c,vec3(.25,.6,.15));c=mix(vec3(y),c,1.10);c=film(c*1.18);
c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.16);c+=vec3(-.004,.001,.010)*(1.-y);o=vec4(c*uFade,1.);}`;
  // The print enlarged to every pixel the screen has: a sharp curve through sixteen neighbours, kept between the lightest and darkest of them, then a breath of film grain.
  var F_DEVELOP = HEAD + `in vec2 vQ;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uTime,uSame;
void main(){vec2 u=vQ*.5+.5,s=u/uPx;vec3 c;
if(uSame>.5){vec3 m=texelFetch(uT,ivec2(s),0).rgb,a=textureLod(uT,u+vec2(uPx.x,0.),0.).rgb,b=textureLod(uT,u-vec2(uPx.x,0.),0.).rgb,e=textureLod(uT,u+vec2(0.,uPx.y),0.).rgb,f=textureLod(uT,u-vec2(0.,uPx.y),0.).rgb;c=clamp(m+(m-(a+b+e+f)*.25)*.32,min(m,min(min(a,b),min(e,f))),max(m,max(max(a,b),max(e,f))));}
else{vec2 t=floor(s-.5)+.5,f=s-t;const float A=.72;vec2 w0=f*(-A+f*(2.*A-A*f)),w1=1.+f*f*((A-3.)+(2.-A)*f),w2=f*(A+f*((3.-2.*A)+(A-2.)*f)),w3=f*f*(-A+A*f),w=w1+w2,p0=(t-1.)*uPx,p1=(t+w2/w)*uPx,p3=(t+2.)*uPx;
vec3 m=textureLod(uT,p1,0.).rgb,a=textureLod(uT,vec2(p1.x,p0.y),0.).rgb,b=textureLod(uT,vec2(p0.x,p1.y),0.).rgb,e=textureLod(uT,vec2(p3.x,p1.y),0.).rgb,g=textureLod(uT,vec2(p1.x,p3.y),0.).rgb;float wm=w.x*w.y,wa=w.x*w0.y,wb=w0.x*w.y,we=w3.x*w.y,wg=w.x*w3.y;
c=(m*wm+a*wa+b*wb+e*we+g*wg)/(wm+wa+wb+we+wg);vec3 lo=min(m,min(min(a,b),min(e,g))),hi=max(m,max(max(a,b),max(e,g)));c=clamp(c,lo-(hi-lo)*.04,hi+(hi-lo)*.04);}
float n=fract(sin(dot(gl_FragCoord.xy+uTime*61.,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)*.017,1.);}`;

  // For the squares the camera stands in: whatever is right in front of the lens melts away, so a tree never hides the taxi.
  var near = function (src) { return src.replace('void main(){', 'void main(){{float q=smoothstep(3.3,5.6,length(uCam.xyz-vP));if(q<1.&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=q)discard;}'); };
  var d = function (src, defs) { return src.replace('#version 300 es\n', '#version 300 es\n' + defs.map(function (k) { return '#define ' + k + '\n'; }).join('')); };
  root.Look = {
    thingN: [V_CITY, near(F_THING)], sheetN: [d(V_CITY, ['CLOTH']), near(F_SHEET)], leafN: [d(V_CITY, ['SOFT', 'WIND']), d(near(F_LEAF), ['SOFT'])],
    wall: [V_CITY, F_WALL], glass: [V_CITY, F_GLASS], sheet: [d(V_CITY, ['CLOTH']), F_SHEET], thing: [V_CITY, F_THING], leaf: [d(V_CITY, ['SOFT', 'WIND']), d(F_LEAF, ['SOFT'])], ground: [V_CITY, F_GROUND], water: [V_FLAT, F_WATER], panel: [V_PANEL, F_PANEL],
    cab: [V_CAB, F_CAB], car: [V_CAR, F_CAR], walk: [V_WALK, F_WALK], glow: [V_GLOW, F_GLOW], shade: [V_SHADE, F_SHADE], rain: [V_RAIN, F_RAIN], sky: [V_FULL, F_SKY], lamp: [V_LAMP, F_LAMP], foot: [V_FOOT, F_FOOT], beam: [V_BEAM, F_BEAM], down: [V_FULL, F_DOWN], up: [V_FULL, F_UP], smear: [V_FULL, F_SMEAR], print: [V_FULL, F_PRINT], develop: [V_FULL, F_DEVELOP]
  };
})(typeof self !== 'undefined' ? self : globalThis);
