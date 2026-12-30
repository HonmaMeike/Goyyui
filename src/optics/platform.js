import * as T from 'three'

// The two raised platforms share one oblique reflection with the same water
// level. The floor material retains its original markings and lamp decals.
const wet = `
 vec2 point=deckPoint.xz;
 vec2 uv=reflected.xy/reflected.w*.5+.5;
 vec3 spots=texture2D(stain,point*.117).rgb;
 vec3 tile=texture2D(stain,point*vec2(.55,.96)).rgb;
 vec2 impact=texture2D(stain,point*vec2(.13,.32)).gr-.5;
 float water=smoothstep(.31,.574,spots.r*.63+tile.r*.37+.14*(spots.g-.5));
 vec2 q=uv+impact*vec2(.002,.035)+(tile.gr-.5)*vec2(.002,.014);
 float fall=1.-clamp(-normalize(deckPoint-cameraPosition).y,0.,1.);
 float weight=(1.-water)*.86+.18;
 vec2 blur=weight*vec2(.0035,.011);
 vec3 haze=texture2D(reflectPlate,q).rgb*.23;
 haze+=(texture2D(reflectPlate,q+blur).rgb+texture2D(reflectPlate,q-blur).rgb)*.155;
 haze+=(texture2D(reflectPlate,q+blur*vec2(.54,-1.96)).rgb+texture2D(reflectPlate,q-blur*vec2(.54,-1.96)).rgb)*.14;
 haze+=(texture2D(reflectPlate,q+blur*vec2(.03,-3.27)).rgb+texture2D(reflectPlate,q-blur*vec2(.03,-3.27)).rgb)*.09;
 float rough=mix(.79,.48,water);
 float sparkle=(.073+.16*water)*(.55+fall*fall*1.24);
 float distanceFade=1.-smoothstep(12.,21.,length(deckPoint-cameraPosition));
 vec3 floorTone=outgoingLight*vec3(.67,.81,.9)*rough;
 float tr=texture2D(stain,point*vec2(.1,1.21)).g-.5;
 floorTone*=1.+.26*tr+.13*(spots.r-.5);
 outgoingLight=mix(outgoingLight,floorTone+haze*sparkle,distanceFade);
 #include <opaque_fragment>
`

export function wetPaving(renderer, scene, camera, floors, grain) {
  const src = floors[0].material
  const m = src.clone()
  const s = renderer.getDrawingBufferSize(new T.Vector2())
  const plate = new T.WebGLRenderTarget(Math.ceil(s.x * 0.42), Math.ceil(s.y * 0.42), {
    type: T.HalfFloatType,
  })
  const cam = camera.clone(),
    proj = new T.Matrix4(),
    up = new T.Vector3(0, 1, 0)
  m.onBeforeCompile = (p) => {
    p.uniforms.reflectPlate = { value: plate.texture }
    p.uniforms.mirrorMatrix = { value: proj }
    p.uniforms.stain = { value: grain }
    p.vertexShader =
      'uniform mat4 mirrorMatrix;varying vec4 reflected;varying vec3 deckPoint;\n' +
      p.vertexShader.replace(
        '#include <project_vertex>',
        `
    deckPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    reflected=mirrorMatrix*vec4(deckPoint,1.);
    #include <project_vertex>`,
      )
    p.fragmentShader =
      'uniform sampler2D reflectPlate,stain;varying vec4 reflected;varying vec3 deckPoint;\n' +
      p.fragmentShader.replace('#include <opaque_fragment>', wet)
  }
  m.customProgramCacheKey = () => 'paving'

  const surface = floors[0].position.y
  const lastPose = new T.Matrix4(),
    lastLens = new T.Matrix4()
  const cut = new T.Plane(),
    plane = new T.Vector4(),
    corner = new T.Vector4()
  const dir = new T.Vector3(),
    at = new T.Vector3()
  const skip = []
  let refreshed = -Infinity
  for (const floor of floors) floor.material = m
  function draw(clock, moving, still) {
    renderer.getDrawingBufferSize(s)
    const w = Math.ceil(s.x * 0.42),
      h = Math.ceil(s.y * 0.42)
    if (w !== plate.width || h !== plate.height) {
      plate.setSize(w, h)
      refreshed = -Infinity
    }
    // Reproject the cached image with the matrix that captured it. At rest
    // only the crew and machinery move, so their reflection can tick slowly.
    camera.updateMatrixWorld(true)
    const changed = !lastPose.equals(camera.matrixWorld) || !lastLens.equals(camera.projectionMatrix)
    if (!changed && !moving && (still || clock - refreshed < 0.3) && Number.isFinite(refreshed)) return 0
    lastPose.copy(camera.matrixWorld)
    lastLens.copy(camera.projectionMatrix)
    refreshed = clock
    cam.position.copy(camera.position)
    cam.position.y = 2 * surface - cam.position.y
    camera.getWorldDirection(dir).reflect(up)
    cam.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(up)
    cam.lookAt(at.copy(cam.position).add(dir))
    cam.updateMatrixWorld(true)
    cam.projectionMatrix.copy(camera.projectionMatrix)
    cut.set(up, -surface - 0.024).applyMatrix4(cam.matrixWorldInverse)
    plane.set(cut.normal.x, cut.normal.y, cut.normal.z, cut.constant)
    corner.set(Math.sign(plane.x), Math.sign(plane.y), 1, 1).applyMatrix4(camera.projectionMatrixInverse)
    plane.multiplyScalar(2 / plane.dot(corner))
    const a = cam.projectionMatrix.elements
    a[2] = plane.x
    a[6] = plane.y
    a[10] = plane.z + 1
    a[14] = plane.w
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)

    // Exclude both the reflector and the transparent glows from this pass.
    scene.traverseVisible((o) => {
      if (o.isSprite || (o.isMesh && (o.material.transparent || o.material === m))) skip.push(o)
    })
    for (const o of skip) o.visible = false
    const reset = renderer.info.autoReset
    try {
      renderer.info.autoReset = false
      renderer.info.reset()
      renderer.setRenderTarget(plate)
      renderer.render(scene, cam)
      return renderer.info.render.calls
    } finally {
      for (const o of skip) o.visible = true
      skip.length = 0
      renderer.setRenderTarget(null)
      renderer.info.autoReset = reset
    }
  }
  return {
    draw,
    invalidate() {
      refreshed = -Infinity
    },
    dispose() {
      for (const floor of floors) floor.material = src
      m.dispose()
      plate.dispose()
    },
  }
}
