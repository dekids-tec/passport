import { lowPower } from "./frames";
import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

function frozenLake() {
  const lake = new Reflector(new T.PlaneGeometry(150, 150), {
    textureWidth: 640,
    textureHeight: 480,
    multisample: 0,
    shader: {
      name: "Hielo",
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        time: { value: 0 },
        impact: { value: -1 },
      },
      vertexShader: `
 uniform mat4 textureMatrix;
 varying vec4 mirror;
 varying vec2 surface;
 void main(){
 surface=position.xy;
 mirror=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
      fragmentShader: `
 uniform sampler2D tDiffuse;
 uniform float time;
 uniform float impact;
 varying vec4 mirror;
 varying vec2 surface;
 void main(){
 vec2 uv=mirror.xy/mirror.w;
 float waves=sin(surface.y*51.+sin(surface.x*2.+time))*.003+sin(surface.y*119.+surface.x+time)*.001;
 waves*=1.-smoothstep(2.,8.,length(surface));
 uv.y+=waves;
 vec3 reflection=texture2D(tDiffuse,uv).rgb;
 float radius=length(surface);
 float shadow=exp(-radius*radius*1.12);
 float ring=sin(radius*26.-time*2.)*exp(-radius*.65);
 vec3 ice=mix(vec3(.135,.039,.29),vec3(.055,.012,.125),smoothstep(0.,12.,radius));
 vec3 surfaceLight=mix(ice,reflection,.24)+waves*2.+ring*vec3(.04,.065,.16)+shadow*vec3(.02,.21,.33);
 float shock=exp(-9.*abs(radius-impact*3.4))*step(0.,impact)*(1.-smoothstep(.1,1.3,impact));
 surfaceLight+=shock*vec3(.45,.96,1.);
 gl_FragColor=vec4(mix(surfaceLight,vec3(.22,.035,.46),smoothstep(16.,58.,radius)),1.);
 }`,
    },
  });
  lake.rotation.x = -Math.PI / 2;
  return lake;
}

function makeRidge(random: () => number) {
  const geometry = new T.PlaneGeometry(
    1,
    1,
    lowPower() ? 168 : 480,
    lowPower() ? 12 : 32,
  );
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const angle = positions.getX(i) * Math.PI * 2;
    const depth = positions.getY(i) + 0.5;
    const ridge =
      5 +
      2 * Math.sin(angle * 13) +
      1.3 * Math.sin(angle * 38) +
      0.65 * Math.cos(angle * 67);
    const distance = 21 + depth * 25 + random() * 1.5;
    const y = (ridge * 0.57 + random() * 1.2) * Math.sin(depth * Math.PI) - 0.9;
    positions.setXYZ(
      i,
      Math.sin(angle) * distance,
      y,
      Math.cos(angle) * distance,
    );
  }
  geometry.computeVertexNormals();
  return new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color: 0x39117b,
      flatShading: true,
      side: T.DoubleSide,
    }),
  );
}

function crystalMaterial() {
  return new T.ShaderMaterial({
    vertexShader: `
 varying vec3 normalView;
 varying vec3 point;
 varying vec3 eye;
 void main(){
 point=position;
 vec4 vertex=vec4(position,1.);
 vec3 facet=normal;
 #ifdef USE_INSTANCING
 vertex=instanceMatrix*vertex;
 mat3 basis=mat3(instanceMatrix);
 facet=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
 #endif
 normalView=normalMatrix*facet;
 vec4 view=modelViewMatrix*vertex;
 eye=view.xyz;
 gl_Position=projectionMatrix*view;
 }`,
    fragmentShader: `
 varying vec3 normalView;
 varying vec3 point;
 varying vec3 eye;
 void main(){
 vec3 n=normalize(normalView);
 vec3 ray=reflect(normalize(eye),n);
 float rim=pow(1.-abs(dot(n,normalize(eye))),2.);
 vec3 spectrum=.5+.5*cos(vec3(0.,2.,4.)+ray.x*6.+point.y*3.+ray.y*5.);
 vec3 color=mix(vec3(.055,.006,.17),vec3(.17,.04,.48),.5+.5*ray.y);
 vec3 transmitted=refract(normalize(eye),n,1./1.31);
 float caustic=pow(max(0.,dot(transmitted,normalize(vec3(.24,-.38,-1.)))),22.);
 color+=caustic*vec3(.08,.38,.46);
 color+=.14*spectrum+rim*vec3(.08,.16,.4);
 color+=.25*smoothstep(.89,1.,sin(ray.x*13.+point.y*4.));
 color=mix(color,vec3(.1,.009,.23),smoothstep(4.,29.,length(eye)));
 gl_FragColor=vec4(color,1.);
 }`,
  });
}

function neonOrbit(radius: number, tilt: number, color: string) {
  const material = new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color(color) },
      radius: { value: radius },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
   varying vec2 pos;
   void main(){
     pos=position.xy;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader: `
   varying vec2 pos;
   uniform float radius;
   uniform vec3 tint;
   void main(){
     float d=abs(length(pos)-radius);
     float width=max(fwidth(d),.002);
     float glow=.52*exp(-d*15.)+.18*exp(-d*5.);
     float line=1.-smoothstep(.003,.003+width,d);
     gl_FragColor=vec4(tint+.26*line,glow+line*.9);
   }`,
  });
  const orbit = new T.Mesh(
    new T.RingGeometry(radius - 0.55, radius + 0.55, 180),
    material,
  );
  orbit.position.set(0, 1.55, -3.3);
  orbit.rotation.set(1.16, tilt, 0);
  const dot = new T.Mesh(
    new T.SphereGeometry(0.048, 16, 12),
    new T.MeshBasicMaterial({ color, fog: false }),
  );
  orbit.add(dot);
  return {
    orbit,
    move(angle: number) {
      dot.position.set(radius * Math.cos(angle), radius * Math.sin(angle), 0);
    },
  };
}

export function buildWorld(scene: T.Group) {
  let seed = 37;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const sky = new T.Mesh(
    new T.SphereGeometry(110, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
 void main(){
 vec3 d=normalize(dir);
 vec3 sky=mix(vec3(.22,.035,.46),vec3(.055,.004,.12),smoothstep(.01,.39,d.y));
 sky+=vec3(.026,.009,.056)*sin(d.x*6.+d.y*5.)*smoothstep(.01,.15,d.y);
 gl_FragColor=vec4(sky,1.);
 }`,
    }),
  );
  const light = new T.DirectionalLight(0xab71ff, 2.55);
  light.position.set(-12, 10, 4);
  const lake = frozenLake();
  scene.add(
    sky,
    light,
    new T.HemisphereLight(0x55e6ff, 0x47119f, 1.32),
    lake,
    makeRidge(random),
  );
  const moon = new T.Mesh(
    new T.SphereGeometry(5, 64, 48),
    new T.MeshStandardMaterial({
      color: 0x7354d7,
      emissive: 0x2d0553,
      fog: false,
      transparent: true,
      opacity: 0.53,
    }),
  );
  moon.position.set(-6, 7.2, -35);
  const ring = new T.Mesh(
    new T.RingGeometry(6.5, 8.4, 120),
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      transparent: true,
      color: 0xa875ff,
      opacity: 0.48,
      fog: false,
    }),
  );
  ring.rotation.set(1.34, -0.32, 0.2);
  moon.scale.setScalar(0.56);
  moon.add(ring);
  scene.add(moon);
  const shard = new T.OctahedronGeometry();
  const ice = crystalMaterial();
  const count = 180;
  const prism = new T.CylinderGeometry(0.69, 1, 1, 6, 3, true).toNonIndexed();
  const points = prism.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i) + 0.5;
    if (y > 0.95) points.setXYZ(i, 0.21, 1, 0);
    else points.setY(i, y - 0.12);
  }
  prism.computeVertexNormals();
  const spikes = new T.InstancedMesh(prism, ice, count);
  const pose = new T.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const r = 13 + random() * 10;
    const height = 0.3 + random() ** 3 * 5;
    pose.position.set(Math.sin(angle) * r, 0, Math.cos(angle) * r);
    pose.rotation.set(random() - 0.5, angle, random() - 0.5);
    pose.scale.set(0.35 + height * 0.19, height, 0.6 + height * 0.14);
    pose.updateMatrix();
    spikes.setMatrixAt(i, pose.matrix);
  }
  scene.add(spikes);
  const floating = Array.from({ length: lowPower() ? 16 : 48 }, (_, i) => {
    const mesh = new T.Mesh(shard, ice);
    const angle = i * 2.4;
    const r = 7 + random() * 4;
    mesh.position.set(
      Math.sin(angle) * r,
      random() * 5 + 0.4,
      Math.cos(angle) * r,
    );
    mesh.scale.setScalar(0.032 + random() * 0.115);
    mesh.scale.y *= 1.65;
    mesh.rotation.set(angle, angle, 0.45);
    scene.add(mesh);
    return { mesh, y: mesh.position.y };
  });
  const dust = new T.BufferGeometry();
  dust.setAttribute(
    "position",
    new T.BufferAttribute(
      Float32Array.from({ length: 3000 }, () => random() * 28 - 14),
      3,
    ),
  );
  const snow = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffffff,
      size: 0.021,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const cyan = neonOrbit(3.15, -0.29, "#45eaff");
  const violet = neonOrbit(3.24, 0.38, "#ad55ff");
  scene.add(snow, cyan.orbit, violet.orbit);
  return {
    lake,
    setPlaying(active: boolean) {
      cyan.orbit.visible = violet.orbit.visible = !active;
    },
    update(t: number, direction: T.Vector3, impact: number) {
      const uniforms = (lake.material as T.ShaderMaterial).uniforms;
      uniforms.time.value = t;
      uniforms.impact.value = impact;
      cyan.move(t * 0.48);
      violet.move(-t * 0.35 + 2);
      snow.rotation.y = t * 0.022;
      snow.position.y = Math.sin(t * 0.35);
      floating.forEach(({ mesh, y }, i) => {
        mesh.position.y = y + 0.19 * Math.sin(t + i);
        mesh.rotation.y = t * 0.47 + i;
        mesh.visible = mesh.position.dot(direction) < 1;
      });
    },
  };
}
