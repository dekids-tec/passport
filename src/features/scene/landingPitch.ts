import { lowPower } from "./frames";
import * as T from "three";

export const floor = -1.52;
export function pitch() {
  const small = lowPower();
  const group = new T.Group();
  group.position.y = floor;
  let state = 272;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const ground = new T.Mesh(
    new T.PlaneGeometry(70, 32),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;
 float hash(vec2 p){return fract(sin(dot(p,vec2(13.187,79.463)))*4375.65);}
 void main(){
 float r=length(p*vec2(.84,1.));
 float lawn=.5+.5*sin(floor(p.y*.85)*3.14159);
 vec3 c=mix(vec3(.04,.23,.28),vec3(.09,.66,.48),exp(-.044*r*r));
 c+=vec3(.022,.043,.028)*lawn+(hash(floor(p*88.))-.5)*.047;
 float line=1.-smoothstep(.015,.035,abs(r-3.64));
 line+=.7*(1.-smoothstep(.012,.028,abs(length(p)-1.38)));
 c+=vec3(.32,.68,.41)*line;
 gl_FragColor=vec4(mix(c,vec3(.225,.153,.5),smoothstep(5.,22.,r)),1.);
 }`,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);
  const dummy = new T.Object3D();
  const blades = new T.InstancedMesh(
    new T.ConeGeometry(1, 1, 3),
    new T.MeshLambertMaterial(),
    small ? 640 : 4200,
  );
  for (let i = 0; i < blades.count; i++) {
    const a = rand() * Math.PI * 2,
      r = rand() * 13;
    const h = (r < 3.9 ? 0.038 : 0.165) * (0.3 + rand());
    dummy.position.set(r * Math.cos(a), h * 0.46, r * Math.sin(a));
    dummy.scale.set(h * 0.24, h, h * 0.18);
    dummy.rotation.set(rand() * 0.44, a, rand() - 0.5);
    dummy.updateMatrix();
    blades.setMatrixAt(i, dummy.matrix);
    blades.setColorAt(
      i,
      new T.Color().setHSL(0.32 + rand() * 0.18, 0.84, 0.16 + rand() * 0.22),
    );
  }
  group.add(blades);
  const hills = new T.InstancedMesh(
    new T.SphereGeometry(1, small ? 12 : 26, small ? 8 : 14),
    new T.MeshStandardMaterial({ roughness: 1 }),
    38,
  );
  for (let i = 0; i < hills.count; i++) {
    const r = 10 + rand() * 16;
    dummy.position.set((rand() - 0.5) * 62, -0.6, -r);
    dummy.rotation.set(0, 0, rand() * 0.36 - 0.18);
    dummy.scale.set(2 + rand() * 6, 0.7 + r * 0.19 * rand(), 3.7);
    dummy.updateMatrix();
    hills.setMatrixAt(i, dummy.matrix);
    hills.setColorAt(
      i,
      new T.Color().setHSL(0.5 + r * 0.008, 0.68, 0.15 + r * 0.007),
    );
  }
  group.add(hills);
  // Layered pines along the far touchline.
  const trees = new T.InstancedMesh(
    new T.ConeGeometry(1, 1, 8),
    new T.MeshLambertMaterial(),
    small ? 126 : 450,
  );
  for (let i = 0; i < trees.count / 3; i++) {
    const x = (rand() - 0.5) * 48,
      z = -6 - rand() * 9,
      h = (1.05 + rand() * 2.45) * (Math.abs(x) < 3 ? 0.6 : 1);
    const tint = new T.Color().setHSL(
      0.49 + rand() * 0.18,
      0.74,
      0.105 + rand() * 0.13,
    );
    for (let j = 0; j < 3; j++) {
      dummy.position.set(x, (0.21 + j * 0.24) * h, z);
      dummy.rotation.set(0, x, 0);
      dummy.scale.setScalar(h * (0.25 - j * 0.043));
      dummy.scale.y = h * 0.64;
      dummy.updateMatrix();
      trees.setMatrixAt(i * 3 + j, dummy.matrix);
      trees.setColorAt(i * 3 + j, tint);
    }
  }
  group.add(trees);
  const dust = new T.BufferGeometry();
  const pts = [];
  for (let i = 0; i < 198; i++)
    pts.push((rand() - 0.5) * 24, rand() * 4, -3 - rand() * 8);
  dust.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const flies = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
      vertexShader: `uniform float time; varying float power;
 void main(){vec3 v=position;v.y+=.27*sin(time+v.x);v.x+=.23*sin(time*.6+v.z);
 power=pow(.5+.5*cos(v.z*46.+time*2.),3.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);gl_PointSize=14.+power*12.;}`,
      fragmentShader: `varying float power; void main(){float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(.78,1.,.45,power*(exp(-r*10.)+.8*exp(-r*64.)));}`,
    }),
  );
  group.add(flies);
  const buds = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial(),
    small ? 85 : 235,
  );
  for (let i = 0; i < buds.count; i++) {
    const a = rand() * 6.28,
      r = 4.1 + rand() * 5;
    dummy.position.set(r * Math.cos(a), 0.09 + rand() * 0.16, r * Math.sin(a));
    dummy.scale.setScalar(0.019 + rand() * 0.044);
    dummy.updateMatrix();
    buds.setMatrixAt(i, dummy.matrix);
    buds.setColorAt(i, new T.Color([0xfff8a5, 0xff95e3, 0x9fffff][i % 3]));
  }
  group.add(buds);
  function shade(x: number, z: number, size: number) {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { alpha: { value: 0.84 } },
        vertexShader: `varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 p;uniform float alpha;void main(){gl_FragColor=vec4(.014,.026,.106,alpha*(1.-smoothstep(.05,.5,length(p))));}`,
      }),
    );
    shadow.position.set(x, 0.026, z);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(size, size * 0.68, 1);
    group.add(shadow);
    return shadow;
  }
  shade(-2.46, 0.26, 2.33);
  shade(2.46, 0.26, 2.39);
  shade(0, -0.56, 2.69);
  const shadeBall = shade(0, 1.3, 1);
  const ring = new T.Mesh(
    new T.RingGeometry(0.47, 0.52, 64),
    new T.MeshBasicMaterial({
      color: 0xe1ff50,
      transparent: true,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.044, 1.32);
  group.add(ring);
  const selection = new T.Mesh(
    new T.RingGeometry(0.97, 1.055, 64),
    new T.MeshBasicMaterial({ color: 0xe1ff50 }),
  );
  selection.rotation.x = -Math.PI / 2;
  group.add(selection);
  function aim(side: number) {
    selection.position.set(side * 2.46, 0.055, side ? 0.26 : -0.56);
  }
  const ball = new T.Group();
  const leather = new T.MeshStandardMaterial({
    color: 0xfffaee,
    roughness: 0.44,
  });
  const seams = new T.MeshStandardMaterial({ color: 0x241842, roughness: 0.4 });
  const radius = 0.367;
  ball.add(new T.Mesh(new T.SphereGeometry(radius, 36, 24), leather));
  // Twelve pentagonal panels on the vertices of an icosahedron.
  const g = new T.IcosahedronGeometry(1);
  const coords = g.attributes.position;
  const seen: T.Vector3[] = [];
  for (let i = 0; i < coords.count; i++) {
    const n = new T.Vector3().fromBufferAttribute(coords, i);
    if (seen.some((v) => v.distanceToSquared(n) < 0.001)) continue;
    seen.push(n);
    const vertices = [0, 0, 1],
      indices = [];
    for (let j = 0; j < 5; j++) {
      const a = (j * Math.PI * 2) / 5;
      vertices.push(0.414 * Math.cos(a), 0.414 * Math.sin(a), 1);
      indices.push(0, j + 1, ((j + 1) % 5) + 1);
    }
    const patch = new T.Mesh(
      new T.PolyhedronGeometry(
        vertices,
        indices,
        radius + 0.002,
        small ? 2 : 5,
      ),
      seams,
    );
    patch.lookAt(n);
    ball.add(patch);
  }
  g.dispose();
  group.add(ball);
  let vx = 0,
    vy = 0,
    elapsed = 0,
    kicker = 0,
    delta = 10,
    active = false;
  const b = ball.position;
  function reset() {
    b.set(0, 1.55, 1.32);
    vx = vy = 0;
    elapsed = 0;
    delta = 10;
  }
  reset();
  function kick(direction: number) {
    if (delta < 0.18) return;
    kicker = Math.abs(b.x) < 1.13 ? 0 : Math.sign(b.x);
    const destination = direction;
    const duration = Math.min(
      0.94 + Math.abs(destination * 2.43 - b.x) * 0.055,
      Math.sqrt((2 * Math.max(0.01, 3.47 - b.y)) / 10.2) + 0.71,
    );
    vx = (destination * 2.43 - b.x) / duration;
    vy = (0.81 - b.y) / duration + 5.1 * duration;
    elapsed = 0;
    delta = 0;
  }
  function update(dt: number, visible: boolean) {
    group.visible = visible;
    if (!visible) {
      active = false;
      return;
    }
    if (!active) {
      reset();
      active = true;
    }
    flies.material.uniforms.time.value += dt;
    delta += dt;
    elapsed += dt;
    if (
      (elapsed > 0.32 || delta < 1) &&
      (vy !== 0 || b.y > radius || vx !== 0)
    ) {
      b.y += vy * dt - 5.1 * dt * dt;
      vy -= 10.2 * dt;
      b.x += vx * dt;
      if (b.y <= radius) {
        b.y = radius;
        vy = vy < -0.78 ? -vy * 0.43 : 0;
        vx *= Math.exp(-dt * 8) * 0.38;
        if (!vy) vx = 0;
      }
      if (Math.abs(b.x) > 2.91) {
        b.x = Math.sign(b.x) * 2.91;
        vx *= -0.33;
      }
      ball.rotation.z -= vx * dt * 2.4;
      ball.rotation.x += Math.abs(vy) * dt;
    }
    shadeBall.position.x = ring.position.x = b.x;
    shadeBall.material.uniforms.alpha.value = 0.86 / (1 + b.y * 0.7);
    ring.scale.setScalar(1.1 + 0.1 * Math.sin(elapsed * 6));
    ring.material.opacity = 0.2 + 0.72 * Math.max(0, 1 - b.y * 0.6);
  }
  return {
    group,
    update,
    kick,
    aim,
    ball: b,
    pulse: (side: number) =>
      side === kicker ? Math.sin(Math.PI * Math.min(1, delta / 0.42)) : 0,
  };
}
