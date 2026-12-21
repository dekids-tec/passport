import * as T from "three";

// One animated surface per companion. Both share a shader and a grounded pivot.
export function companion(element: "water" | "mist", sharp: boolean) {
  const water = element === "water";
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const skin = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, liquid: { value: water ? 1 : 0 } },
    vertexShader: `
      uniform float clock, liquid;
      varying vec3 local, view, surfaceNormal;
      vec3 deform(vec3 p){
        float t = clock;
        if(liquid > .5){
          float rise = smoothstep(.24,1.,p.y);
          p.xz *= .84 - .24*p.y + .045*sin(7.*p.y-t*3.);
          p.x += rise*(.28+.12*sin(t*2.)) + .04*sin(4.*p.y+t*3.);
          p.y += .26*rise*rise;
          p.y = max(-.94,p.y);
        }else{
          float swell = sin(7.*p.x+t)*cos(6.*p.y-t)*cos(5.*p.z+t*.7);
          p *= 1. + .14*swell + .07*sin(9.*p.y+t*1.6);
          p *= vec3(.97,.83,.74);
        }
        return p;
      }
      void main(){
        vec3 p = deform(position);
        vec3 axis = abs(position.y)<.98 ? vec3(0.,1.,0.) : vec3(1.,0.,0.);
        vec3 u = normalize(cross(axis,position))*.01;
        vec3 v = cross(position,u);
        vec3 du = deform(normalize(position+u))-p;
        vec3 dv = deform(normalize(position+v))-p;
        surfaceNormal = normalMatrix*normalize(cross(du,dv));
        local = p;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        view = -mv.xyz;
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform float clock, liquid;
      varying vec3 local, view, surfaceNormal;
      void main(){
        vec3 n = normalize(surfaceNormal);
        vec3 v = normalize(view);
        float edge = pow(1.-max(dot(n,v),0.),2.);
        float band = .5+.5*sin(7.*local.y+2.*sin(local.x*3.+clock*1.8)+clock);
        float light = clamp(.48+.42*local.y+.2*n.y-.13*n.x,0.,1.);
        vec3 color;
        if(liquid>.5){
          vec3 violet = vec3(75.,28.,138.)/255.;
          vec3 lime = vec3(192.,255.,41.)/255.;
          float flow = local.y - .22*local.x + .12*(band-.5);
          color = mix(violet,vec3(.68,.49,1.),smoothstep(-.65,.42,flow));
          color = mix(color,lime,smoothstep(.22,.81,flow));
          color += vec3(.14,.10,.17)*smoothstep(.65,.95,band) + .1*(light-.5);
          float glint = max(dot(n,normalize(vec3(-.46,.59,.71))),0.);
          color += pow(glint,38.)*.94 + edge*vec3(.82,.76,1.);
        }else{
          color = mix(vec3(.51,.14,.94),vec3(1.,.66,.62),light);
          color += vec3(.23,.12,.13)*band + edge*vec3(.52,.36,.48);
        }
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const shell = new T.Mesh(
    new T.SphereGeometry(1, sharp ? 64 : 48, sharp ? 48 : 36),
    skin,
  );
  body.add(shell);
  const sphere = new T.SphereGeometry(1, sharp ? 24 : 16, sharp ? 16 : 12);
  function oval(
    parent: T.Group,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(sphere, new T.MeshBasicMaterial({ color }));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  const face = new T.Group();
  body.add(face);
  const ink = 0x170c41;
  const eyes = [-1, 1].map((side) => {
    const eye = new T.Group();
    face.add(eye);
    eye.position.set(side * 0.294, 0.04, 0.8);
    oval(eye, ink, 0, 0, 0, 0.113, 0.158, 0.093);
    oval(eye, 0xffffff, -0.027, 0.047, 0.084, 0.036, 0.039, 0.018);
    oval(eye, 0xffffff, 0.036, -0.048, 0.086, 0.016, 0.016, 0.009);
    oval(
      face,
      water ? 0xff86b9 : 0xff9dad,
      side * 0.456,
      -0.147,
      0.757,
      0.095,
      0.045,
      0.05,
    );
    return eye;
  });
  const smile = new T.QuadraticBezierCurve3(
    new T.Vector3(-0.12, -0.127, 0.931),
    new T.Vector3(0, -0.294, 0.954),
    new T.Vector3(0.12, -0.127, 0.931),
  );
  face.add(
    new T.Mesh(
      new T.TubeGeometry(smile, 12, 0.022, 6),
      new T.MeshBasicMaterial({ color: ink }),
    ),
  );
  const wisps = Array.from({ length: water ? 5 : 10 }, (_, i) => {
    const size = water ? 0.08 + 0.03 * (i % 3) : 0.29 + 0.08 * (i % 3);
    const dot = oval(
      body,
      water ? 0xc0ff29 : i % 2 ? 0xffcebe : 0xff86ed,
      0,
      0,
      0,
      size,
      size,
      size,
    );
    if (!water) {
      dot.material.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying float vapor;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
        vapor = pow(max(0., (normalMatrix * normal).z / length(normalMatrix * normal)), 3.);`,
          );
        shader.fragmentShader =
          "varying float vapor;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `diffuseColor.a *= vapor;
        #include <opaque_fragment>`,
          );
      };
    }
    dot.material.transparent = true;
    dot.material.depthWrite = false;
    return dot;
  });
  function pose(t: number, kick: number, look: number, height: number) {
    skin.uniforms.clock.value = t;
    const pulse = 0.04 * Math.sin(3 * t) - 0.16 * kick;
    body.scale.set(1 - pulse * 0.53, 1 + pulse, 1 - pulse * 0.53);
    body.position.y = (water ? 0.94 : 0.91) * (1 + pulse);
    body.rotation.z = 0.045 * Math.sin(t * 2) - 0.14 * kick;
    face.rotation.y = 0.27 * look;
    face.rotation.x = -Math.min(0.22, height * 0.13);
    for (const eye of eyes) eye.scale.y = Math.sin(t * 1.87) > 0.993 ? 0.07 : 1;
    wisps.forEach((dot, i) => {
      const rise = (t * (water ? 0.58 : 0.33) + i * 0.381) % 1;
      const side = i % 2 ? 1 : -1;
      dot.position.set(
        side *
          ((water ? 0.94 : 0.84) +
            0.14 * Math.sin(t * 2 + i) -
            rise * rise * 0.55),
        -0.59 + rise * 2.13,
        -0.12 + 0.22 * Math.cos(i + t),
      );
      dot.material.opacity = Math.sin(Math.PI * rise) * (water ? 0.93 : 0.54);
      dot.scale.y = dot.scale.x * (water ? 1.24 : 1 + 0.23 * Math.sin(i + t));
    });
  }
  return { root, pose };
}
