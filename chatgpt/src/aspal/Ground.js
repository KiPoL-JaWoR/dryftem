// Surfaces of both ASPAL layouts, written in GLSL and evaluated in world metres.
// `way` carries the lateral offset and distance along the road (99 elsewhere).
export const groundShader = `
varying vec2 way;
uniform sampler2D grit;
float fb(vec2 p){return noise(p)*.55+noise(p*2.3+5.)*.28+noise(p*5.1+9.)*.17;}
float edgeOf(vec2 p){
 vec2 i=floor(p),u=fract(p);float a=9.,b=9.;
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y)),c=i+o;
  float d=length(o+vec2(hash(c+3.1),hash(c+71.7))-u);if(d<a){b=a;a=d;}else b=min(b,d);}
 return b-a;
}
struct Soil{vec3 c;vec3 n;float gloss;float pool;};
vec3 turf(vec2 p,vec4 g){
 float a=fb(p*.19),b=fb(p*1.7+3.);
 vec3 c=mix(vec3(.040,.062,.020),vec3(.098,.112,.042),a);
 c=mix(c,vec3(.155,.142,.075),smoothstep(.55,.8,fb(p*.33+60.))*.6);
 return c*(.55+.55*b+.5*g.z);
}
vec3 earth(vec2 p,vec4 g,float near){
 float a=fb(p*.8+11.);
 vec3 c=mix(vec3(.130,.104,.074),vec3(.225,.192,.145),a)*(.62+.72*g.z);
 if(near>0.){vec2 q=p*9.;vec2 i=floor(q);float r=length(fract(q)-.5-.3*(vec2(hash(i),hash(i+9.))-.5)),s=.12+.28*hash(i+21.);
  c=mix(c,vec3(.27,.26,.24)*(.6+.7*hash(i+4.)),(1.-smoothstep(s*.8,s,r))*step(.62,hash(i+33.))*near);}
 return c;
}
Soil soil(vec3 at,vec3 tint,float d,float night){
 vec2 p=at.xz;float u=way.x,s=way.y,px=fwidth(p.x)+fwidth(p.y),near=1.-smoothstep(10.,46.,d);
 vec4 g=texture2D(grit,p*.43),far=texture2D(grit,p.yx*.083+.31);
 // The baked tile carries alligator cracks; only a trace of them is wanted here.
 g.z=max(g.z,.34);far.z=max(far.z,.36);
 vec2 slope=g.xy*2.-1.;
 Soil o;o.pool=0.;o.gloss=0.;
 bool lane=abs(u)<20.,line=max(tint.r,tint.g)>.7;
 if(at.y<-.0235){o.c=turf(p,g);o.c=mix(o.c,earth(p,g,near),smoothstep(.63,.74,fb(p*.27+40.))*.75);o.n=vec3(slope.x,0.,slope.y)*.75*fx[1];}
 else if(at.y<-.0135){
  o.c=earth(p,g,near);
  if(lane)o.c=mix(o.c,turf(p,g),smoothstep(7.7,9.9,abs(u)+3.4*(fb(p*.7)-.5)));
  o.pool=smoothstep(.6,.72,fb(p*.21+70.))*wet;
  o.c*=1.-.42*wet;o.n=vec3(slope.x,0.,slope.y)*.8*(1.-o.pool)*fx[1];o.gloss=o.pool*.8;
 }else{
  float big=fb(p*.085),mid=fb(p*.6+3.),rub=0.,crack=0.,rough=1.;
  vec3 c;
  bool slab=!lane&&!line&&tint.r<.47;
  if(slab){
   // Cast concrete: joints, stains, spun tyre marks of the skid pad
   c=mix(vec3(.170,.166,.156),vec3(.262,.257,.240),big)*(.80+.32*mid)*(.80+.40*g.z);
   vec2 q=(p+vec2(-93.,67.))/4.,j=abs(fract(q+.5)-.5)*4.;
   c*=.93+.14*hash(floor(q));
   float joint=1.-smoothstep(.012,.020+px,min(j.x,j.y));
   c=mix(c,mix(vec3(.05),vec3(.05,.075,.025),step(.6,fb(p*.5+9.))),joint*.8);
   if(near>0.)crack=(1.-smoothstep(.002,.006+px*.23,edgeOf(p*.23+.4*vec2(noise(p),noise(p+9.)))))*smoothstep(.55,.66,fb(p*.16+7.))*near;
   for(int i=0;i<2;i++){vec2 e=p-vec2(i==0?121.:161.,-23.);float r=length(e),a=atan(e.y,e.x);
    rub=max(rub,smoothstep(.5,.72,noise(vec2(r*2.3+sin(a*2.+float(i))*1.1,a*1.2+9.)))*smoothstep(5.,8.,r)*(1.-smoothstep(13.,17.,r))*.72);}
   float a2=length(p-vec2(141.,-23.));rub=max(rub,smoothstep(.52,.74,noise(vec2(a2*1.9+2.*fb(p*.06),3.)))*smoothstep(26.,31.,a2)*(1.-smoothstep(37.,42.,a2))*.6);
   rough=.8;
  }else{
   // Rolled asphalt: bleached binder, bare aggregate, repairs and sealed cracks
   c=mix(vec3(.128,.130,.133),vec3(.205,.201,.190),big)*(.84+.28*mid)*(.50+.98*g.z);
   c*=.86+.28*far.z;
   c+=vec3(.05)*step(.955,g.w)*near;
   vec2 w2=p*.21+.45*vec2(noise(p*.9),noise(p*.9+9.));
   if(near>0.)crack=(1.-smoothstep(.002,.009+px*.4,edgeOf(p*.42+.3*vec2(noise(p*2.),noise(p*2.+9.)))))*smoothstep(.53,.66,fb(p*.17+7.))*near;
   float tar=(1.-smoothstep(.006,.010+px*.12,edgeOf(w2)))*smoothstep(.58,.62,fb(p*.07+31.));
   c=mix(c,vec3(.040,.041,.043),tar*.8);rough-=tar*.45;
   if(lane){
    vec2 cell=vec2(floor(s/11.),floor((u+6.)/3.)),f=vec2(fract(s/11.)*11.,fract((u+6.)/3.)*3.);
    float pick=hash(cell+5.);
    if(pick>.87){vec2 b=min(f,vec2(11.*(.35+.6*hash(cell)),3.)-f);float in1=step(0.,min(b.x,b.y));
     c=mix(c,c*mix(.6,1.25,step(.94,pick)),in1);c=mix(c,vec3(.022),in1*(1.-smoothstep(.02,.035+px,min(b.x,b.y))));}
    c*=1.-.45*(1.-smoothstep(.008,.02+px,abs(u+.02*sin(s))))*step(.35,noise(vec2(s*.12,2.)));
    // Years of drifting: a polished line and long, broken double marks
    float k=.0068295,line0=2.3*sin(s*k*4.+1.)+1.1*sin(s*k*9.);
    rub=.34*exp(-pow((u-line0)/2.,2.))*(.7+.5*noise(vec2(s*.05,u*.6)));
    for(int i=0;i<5;i++){float n=float(i);
     float c0=(hash(vec2(n,3.))-.5)*7.+2.1*sin(s*k*(3.+n*2.)+n*2.),half2=.74*(.45+.55*abs(sin(s*k*(2.+n)+n)));
     float t=1.-smoothstep(.085,.13+px*.5,abs(abs(u-c0)-half2));
     rub=max(rub,t*smoothstep(.44,.60,noise(vec2(s*.052+n*9.,n)))*(.62+.38*noise(vec2(u*40.,s*.9)))*.92);}
    float dust=smoothstep(3.9,6.1,abs(u)+1.6*(fb(p*.9)-.5));
    c=mix(c,vec3(.185,.158,.118)*(.6+.8*g.z),dust*.52);rub*=1.-dust*.6;
   }
  }
  c*=1.-.66*crack;c=mix(c,vec3(.034,.034,.036)*(.75+.5*g.z),rub*.70);rough-=rub*.25;
  if(line){
   // Road paint and kerbs: chalky, scuffed by tyres, gone over the stones
   float worn=smoothstep(.40,.66,g.z*.46+fb(p*2.6)*.66),kerb=float(tint.r>.85&&tint.g<.3||abs(u)>5.52&&lane);
   vec3 paint=tint*vec3(.60,.58,.55)*(.80+.3*mid);
   if(tint.r>.85&&tint.g<.3)paint=vec3(.42,.040,.026)*(.75+.5*mid);
   if(tint.g>.9&&tint.r<.3)paint=vec3(.075,.40,.29)*(.8+.3*mid);
   float rubbed=smoothstep(.5,.72,noise(vec2(s*.21,u*9.)))*kerb;
   paint=mix(paint,vec3(.05),rubbed*.62);
   c=mix(paint,c,worn*mix(.72,.38,kerb));
  }else if(tint.r<.2)c=vec3(.03)*(.6+.8*g.z);
  float basin=fb(p*.13+20.)+.10*(g.z-.5);
  o.pool=smoothstep(.50,.62,basin)*wet;
  c*=mix(1.,.56,wet*rough);
  c=mix(c,c*.7,o.pool);
  o.c=c*mix(1.,1.7,night);
  o.n=vec3(slope.x,0.,slope.y)*(slab?.10:.20)*rough*(1.-.93*o.pool)*(1.-.5*wet)*fx[1];
  o.gloss=mix(mix(.17,.06,rough),.44+.54*o.pool,wet)+.10*rub*(1.-wet);
 }
 return o;
}
// Sheet steel, shutters and masonry above the ground.
vec3 facade(vec3 at,vec3 tint,inout vec3 N,float d){
 float along=abs(N.x)>abs(N.z)?at.z:at.x,px=fwidth(along)+fwidth(at.y);
 float stain=noise(vec2(along*2.6,at.y*.33)),fine=noise(vec2(along,at.y)*23.);
 vec3 c=tint;
 bool flat1=N.y>.6;
 if(tint.r<.12){c=mix(vec3(.062,.070,.078),vec3(.095,.100,.102),stain);
  if(!flat1){float r=along*5.2,k=1.-smoothstep(.04,.22,px);N=normalize(N+(abs(N.x)>abs(N.z)?vec3(0,0,1):vec3(1,0,0))*sin(r*6.2832)*.34*k);c*=1.-.28*k*smoothstep(.6,1.,cos(r*6.2832));}}
 else if(tint.r<.5)c=mix(vec3(.21,.205,.19),vec3(.31,.30,.28),stain);
 else c*=vec3(.62,.60,.58);
 float drip=smoothstep(.62,.9,noise(vec2(along*5.,at.y*.18+7.)));
 c=mix(c,c*vec3(.62,.50,.40),drip*.45*float(!flat1));
 c*=.93+.14*fine;c=mix(c,vec3(.12,.10,.075),.5*exp(-at.y*2.6)*(.5+stain));
 return c;
}
`
