import * as T from 'three'

const bands = `
  vec3 albedo=diffuseColor.rgb;
  float red=albedo.r,green=albedo.g,blue=albedo.b;
  float bronze=step(green*1.25,red)*step(blue*2.05,green)*step(red*.18,green);

  float steel=step(red,blue)*step(green*.87,blue)*(1.-smoothstep(.35,.78,blue))*(1.-smoothstep(.065,.14,red-green));
`
const weather = `
  float dark=1.-smoothstep(.006,.085,max(max(red,green),blue));
  float enamel=(1.-bronze)*(1.-steel);
  float chipped=smoothstep(.3,.94,vPanel.w);
  vec2 tx=vec2(vPanel.x+.67*vPanel.z,vPanel.y+.411*vPanel.z);
  vec3 stamp=texture2D(grain,tx*.51).rgb;
  float brush=texture2D(grain,tx*vec2(.055,.76)).g;
  float freckles=stamp.r-.5;
  float flakes=smoothstep(.27,.62,stamp.r)*chipped;
  float scratch=stamp.b;
  vec3 lRGB=pow(max(vec3(0.),albedo),vec3(1.08,1.11,1.09))*vec3(1.02,.95,.94);
  lRGB=mix(lRGB, albedo*vec3(1.15,1.16,1.36)+vec3(.015,.01,.003),bronze);
  lRGB=mix(lRGB,albedo*1.69+vec3(.011,.014,.023),steel);
  float soot=.14*(1.-smoothstep(.86,2.27,vPanel.y))*smoothstep(.32,.62,stamp.r);
  lRGB*=1.-soot;
  vec3 scuffed=vec3(.24,.22,.19);
  lRGB=mix(lRGB,scuffed,min(.5,(.46*scratch+.3*flakes)*(1.-bronze)));
  lRGB*=.99+freckles*.44+(stamp.g-.5)*.045;
  diffuseColor.rgb=mix(lRGB,albedo,trainLight);
  float surface=clamp(.02+.90*bronze+.78*steel+.08*enamel+.26*flakes,0.,1.);
  #ifndef USE_ENVMAP
    surface*=.54;
  #endif
  metalnessFactor=mix(surface,0.,trainLight);
  roughnessFactor=clamp(.302+.08*dark+.06*steel-.069*bronze + .29*freckles + .075*(brush-.5) -.06*flakes +.09*scratch,.155,.75);
`
// Sharp uses a single pass and no extra samplers. Two long workshop windows
// and the skylight move over the curved panels as the view rotates.
const enamel = `
  material.specularColor=mix(vec3(.043,.048,.063),vec3(.157,.184,.24),steel);
  material.specularColor=mix(material.specularColor,vec3(.27,.14,.047),bronze);
  material.specularShininess=47.+22.*steel+42.*bronze;
  material.diffuseColor *= vec3(1.,.975,.98) + steel*.12;
`
const strips = `
  vec3 ray=reflect(-viewRay,normal);
  float pane=1.-smoothstep(.05,.22,abs(ray.y-.52));
  float lamp=1.-smoothstep(.012,.119,abs(ray.y-.17));
  vec3 strip=vec3(.3,.55,.95)*pane+lamp*vec3(1.,.56,.20);
  outgoingLight+=strip*(.023+.093*steel+.13*bronze+fade*.10);
  outgoingLight+=smoothstep(.78,1.,vPanel.w)*vec3(.038,.022,.013);
`
const light = `
  vec3 viewRay=normalize(vViewPosition);
  float grazing=1.-clamp(dot(normal,viewRay),0.,1.);
  float fade=grazing*grazing*grazing;
  vec3 edgeColor=mix(vec3(1.,.35,.08),vec3(.21,.44,1.),smoothstep(-.36,.55,normal.y+.17*normal.x));
  outgoingLight+=edgeColor*fade*(.11+.22*bronze+.08*steel)*smoothstep(-.08,.25,normal.y+.8);
  if(firePosition.w>0.){
    vec3 toFire = (viewMatrix*vec4(firePosition.xyz,1.)).xyz + vViewPosition;
    float dSq = max(.0001,dot(toFire,toFire));
    float k = max(0.,1.-dSq/(firePosition.w*firePosition.w));
    float ndl = max(0.,dot(normal,toFire*inversesqrt(dSq)));
    outgoingLight+=fireColor*(albedo*.72+.084+.11*bronze+.065*steel)*ndl*k*k;
  }
`
const lamps = `
  float cold=step(albedo.r*.97,albedo.b);
  vec3 led=albedo*(mix(3.25,3.45,cold)+railPower*2.);
  led*=.83+.38*max(0.,normal.y)+.18*max(0.,normal.x);
  led*=mix(vec3(1.,.81,.5),vec3(.5,1.,1.),cold);
  outgoingLight=mix(outgoingLight,mix(albedo*(1.045+railPower),led,lampBoost),trainLight);
`
const flat = `
  outgoingLight = mix(outgoingLight, diffuseColor.rgb * (1.02 + railPower), trainLight);
`

// All tiers share the authored occlusion, paint masks and per-rig energy.
// Keep them in the same draw as the body even at the highest quality.
export function finishMaterial(uniforms, coat) {
  const rich = !!coat?.grain
  const mat = rich
    ? new T.MeshStandardMaterial({
        envMap: coat.env,
        envMapIntensity: coat.ambient,
        roughness: 1,
        metalness: 1,
        vertexColors: true,
      })
    : new T.MeshPhongMaterial({ vertexColors: true, specular: 0x485370, shininess: 36 })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    let vs =
      `attribute float finish; uniform vec3 railTint[3]; varying float trainLight;
` +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `#include <color_vertex>
       trainLight=float(finish==1.||finish==4.);
       if(finish==4.) vColor.rgb*=railTint[2];
       if(finish==2.) vColor.rgb*=railTint[0];
       if(finish==3.) vColor.rgb*=railTint[1];`,
      )
    let fs = 'varying float trainLight; uniform float railPower;\n' + shader.fragmentShader
    if (coat) {
      Object.assign(shader.uniforms, coat.uniforms)
      vs =
        'attribute vec4 rolled; varying vec4 vPanel;\n' +
        vs.replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n objectNormal=rolled.xyz; vPanel=vec4(position,rolled.w);',
        )
      fs =
        `varying vec4 vPanel;uniform vec4 firePosition;uniform vec3 fireColor;uniform float lampBoost;\n` + fs
      if (rich) {
        fs =
          'uniform sampler2D grain;\n' +
          fs.replace(
            '#include <metalnessmap_fragment>',
            '#include <metalnessmap_fragment>\n' + bands + weather,
          )
      } else {
        fs = fs.replace(
          '#include <lights_phong_fragment>',
          '#include <lights_phong_fragment>\n' + bands + enamel,
        )
      }
    }
    const finish = coat ? light + (coat.env ? '' : strips) + lamps : flat
    shader.vertexShader = vs
    shader.fragmentShader = fs.replace('#include <opaque_fragment>', finish + '\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () =>
    'rail-enamel-' + (rich ? (coat.env ? 'pbr' : 'direct') : coat ? 'polished' : 'simple')
  return mat
}
