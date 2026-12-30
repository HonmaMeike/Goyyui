import { ShaderMaterial, DoubleSide } from 'three'

// One pass per animated joint. The last two bytes distinguish the surface
// and baked short-range visibility. Directional glints are evaluated in
// camera space, so the gilt rope, boots and satin catch light on a turn.
const vertexShader = `
attribute vec2 finish;
varying vec3 pigment, oriented, eye;
varying vec2 skin, fabric;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  eye=-mv.xyz;
  oriented=normalize(normalMatrix*normal);
  pigment=mix(color*.07739938,pow(color*.9478673+.0521327,vec3(2.4)),step(.04045,color));
  skin=position.xy*1.5+.5;
  if(position.z<.001)skin.x=.001;
  fabric=finish;
  gl_Position=projectionMatrix*mv;
}`

const fragmentShader = `
varying vec3 pigment, oriented, eye;
varying vec2 skin, fabric;
#ifdef FACE
  uniform sampler2D printMap;
  uniform vec4 expression;
  vec3 portrait(vec2 coord){
    vec2 p=(vec2(coord.x,1.-coord.y)-.5)*200.;
    vec3 result=texture2D(printMap,vec2(coord.x*.75,.25+coord.y*.75)).rgb;
    float eyeSide=mix(expression.x,expression.y,step(0.,p.x));
    if(eyeSide>.5){
      vec2 eye=vec2(abs(p.x),p.y+42.);
      vec2 uv=vec2(.75,1.-.25*(eyeSide-1.))+vec2(.25,-.25)*clamp(eye/100.,.01,.99);
      vec3 ink=texture2D(printMap,uv).rgb;
      float mask=smoothstep(6.,14.,eye.x)*(1.-smoothstep(78.,97.,eye.x))*
         smoothstep(-30.,-23.,p.y)*(1.-smoothstep(29.,41.,p.y));
      result=mix(result,ink,mask);
    }
    if(expression.z>.5){
      vec2 mouth=(p-vec2(0.,44.))*vec2(1.,1./max(.7,expression.w));
      vec2 uv=vec2(.25*(expression.z-1.),.25)+vec2(.25,-.25)*clamp((mouth+50.)/100.,.01,.99);
      vec3 ink=texture2D(printMap,uv).rgb;
      result=mix(result,ink,(1.-smoothstep(21.,30.,abs(mouth.x)))*(1.-smoothstep(14.,18.,abs(mouth.y))));
    }
    return result;
  }
#endif
const vec3 key=vec3(-.474,.594,.65);
float positive(float x){return max(0.,x);}
float panel(float delta,float w){return 1.-smoothstep(.35*w,w,abs(delta));}

vec3 gilt(vec3 r, vec3 tint, float nl, float rim){
  float stripe=r.y-.22*r.x;
  vec3 bright=vec3(1.,.86,.4);
  vec3 metal=tint*(.38+.19*nl)*vec3(1.,.648,.282);
  metal*=1.-.57*panel(r.x-.35,.23)*smoothstep(-.2,.56,r.z);
  metal+=vec3(.85,.52,.126)*panel(r.x+.22,.31)*smoothstep(-.7,.52,r.z);
  metal+=vec3(1.16,.97,.68)*panel(r.x-.75,.12)*smoothstep(.0,.29,r.z);
  metal+=vec3(.34,.264,.078)*smoothstep(-.14,.7,stripe);
  metal*=1.-.51*panel(stripe+.10,.15);
  metal+=bright*panel(stripe+.35,.09)*.64;
  metal+=bright*panel(stripe-.43,.083)*.53;
  metal+=bright*panel(r.x+.62,.144)*smoothstep(-.56,.07,r.z)*1.36;
  metal+=vec3(1.,.83,.52)*rim*.48;
  return metal;
}

void main(){
  vec3 n=normalize(oriented);
  if(!gl_FrontFacing)n=-n;
  vec3 v=normalize(eye);
  vec3 r=reflect(-v,n);
  float nv=clamp(dot(n,v),0.,1.);
  float keyLight=dot(n,key);
  float cheek=mix(.02,1.,smoothstep(-.82,.97,keyLight));
  float fill=positive(dot(n,vec3(.741,.11,.66)));
  float side=positive(dot(n,vec3(.78,.49,-.38)));
  float back=positive(dot(n,vec3(-.72,.48,-.49)));
  float rim=(1.-nv)*(1.-nv);
  float spec=clamp(dot(n,normalize(v+key)),0.,1.);
  int type=int(fabric.x+.5);
  float occlusion=max(.13,fabric.y/255.);
  vec3 base=pigment;
  vec3 warmth=vec3(1.,.951,.925);
  vec3 cool=vec3(.69,.74,1.);
  vec3 diffuse=vec3(.365,.318,.432)+.804*cheek*warmth+.228*fill*cool;
  float sheen=.027;
  float exponent=38.;
  float edge=.078;
  if(type==2||type==8){ // brushed leather, enamel
    sheen=.223;
    exponent=54.;
    edge=.129;
  }else if(type==1){
    sheen=.064;
    edge=.121;
  }else if(type==5||type==11){
    sheen=.72;
    exponent=103.;
  }else if(type==7){
    sheen=.141;
    exponent=41.;
    edge=.153;
  }
  float shine=pow(spec,exponent);
  vec3 c=base*diffuse;
  if(type==9||type==4){
    #ifdef FACE
      if(type==9)base=portrait(skin);
    #endif
    float soft=clamp(.693+keyLight*.394+.064*fill,0.,1.07);
    vec3 light=mix(vec3(.77,.445,.491),vec3(1.018,.99,1.),soft);
    c=base*light*mix(vec3(.66,.54,.61),vec3(1.),occlusion);
    c+=warmth*shine*.012+vec3(.059,.023,.02)*rim;
  }else{
    float bounce=side*side+back*back;
    c+=warmth*shine*sheen;
    c+=(.45*rim+bounce)*cool*edge;
    if(type==7) {
      c*=vec3(.786,.811,.914);
      // Long softbox across the bevel of each curl, plus a cool rear fill.
      vec3 axis=normalize(vec3(-.242,.42,.88));
      float streak=panel(dot(n,axis)-.81,.076)*smoothstep(.35,1.,n.z)*smoothstep(-.16,.34,n.y);
      c+=vec3(.076,.059,.095)*streak;
      c+=pow(spec,9.)*vec3(.026,.018,.039);
      c+=pow(positive(dot(n,vec3(.561,.257,.786))),38.)*vec3(.042,.035,.067);
    }
    if(type==0){
      // Pastel bounce on ivory. Preserve a cooler edge at the backlit hem.
      c*=mix(vec3(.862,.857,.893),vec3(1.042,.993,.965),cheek);
    }
    if(type==6) {
      vec3 gold=gilt(r,base,cheek,rim);
      float silver=smoothstep(-.12,.04,base.b-base.r);
      c=mix(gold,vec3(.78,.88,1.)*(dot(gold,vec3(.511,.36,.129))+.11),silver);
    }
    if(type==12)c=base*(1.27+.247*fill)+vec3(.2,.31,.34)*pow(spec,62.)+.136*rim;
    c*=mix(vec3(.145,.102,.188),vec3(1.),occlusion);
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
export function glaze(atlas, expression) {
  return new ShaderMaterial({
    name: atlas ? 'Crew · portrait' : 'Crew · studio',
    vertexColors: true,
    side: DoubleSide,
    defines: atlas ? { FACE: 1 } : {},
    uniforms: atlas ? { printMap: { value: atlas }, expression: { value: expression } } : {},
    vertexShader,
    fragmentShader,
  })
}
