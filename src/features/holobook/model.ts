import { lowPower, pixels } from "../scene";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { PassportView } from "@/features/passport/types";
import { cloudSeeds, page, type Art, type Spread } from "./artwork";

export type Pose = {
  from: number;
  to: number;
  progress: number;
  corner: number;
  yaw: number;
  pitch: number;
  spin: number;
  light: number;
  pulse: number;
  focus: number;
};
const mix = T.MathUtils.lerp;
const vertexShader = `
varying vec2 p;
varying vec3 N;
void main(){p=uv;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const printShader = `
varying vec2 p; varying vec3 N;
uniform sampler2D front,back;
uniform float light,time,cover,shadow,stamp,fold,shadowEdge;
float grain(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
void main(){
 vec2 uv=p;
 if(!gl_FrontFacing) uv.x=1.-uv.x;
 vec2 corner=abs(uv-.5)*vec2(1.,1.66)-vec2(.435,.765);
 if(length(max(corner,0.))>.065)discard;
 vec3 col=gl_FrontFacing?texture2D(front,uv).rgb:texture2D(back,uv).rgb;
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
 float k=gl_FrontFacing?cover:0.;
 float luminance=dot(col,vec3(.25,.65,.1));
 float band=uv.x+.52*uv.y-light-n.x*.46;
 float shine=exp(-33.*band*band);
 float foil=k*smoothstep(.36,.69,luminance);
 // Foil relief follows the outlines of the print, including the logo.
 float relief=clamp(dFdy(luminance)-.45*dFdx(luminance),-.45,.45);
 float chroma=max(col.r,max(col.g,col.b))-min(col.r,min(col.g,col.b));
 float metal=(1.-k)*smoothstep(.52,.86,luminance)*smoothstep(.08,.19,chroma);
 float edge=min(min(uv.x,1.-uv.x),1.6*min(uv.y,1.-uv.y));
 float leather=grain(floor(uv*vec2(310.,510.)))-.5;
 float sparkle=exp(-170.*band*band);
 float ink=stamp*step(.15,uv.x)*step(uv.x,.85)*smoothstep(.13,.33,max(col.b,col.r)-min(col.g,col.r));
 vec3 rainbow=.5+.5*cos(vec3(0.,2.1,4.2)+band*8.+time*.56);
 col*=.65+.35*abs(n.z)+.13*n.y-.17*n.x;
 col+=k*(.36*relief+.1*leather*(1.-foil));
 col+=metal*((rainbow-.42)*.49+sparkle*.5+.16*relief);
 col+=k*(.16*exp(-125.*edge)-.12*exp(-260.*edge));
 col+=k*.14*pow(max(0.,dot(n,normalize(vec3(-.34,.55,.72)))),17.);
 col+=foil*(rainbow-.45)*.57+.28*shine*(k+ink)*rainbow;
 col+=.05*shine+.06*k*pow(1.-abs(n.z),.55);
 col+=(grain(floor(uv*vec2(620.,1024.)))-.5)*(.026+.057*k);
 col*=1.-(1.-k)*.34*exp(-17.*p.x);
 // Distance to the projected free edge of the turning sheet.
 float penumbra=.022+.14*shadow;
 float occlusion=1.-smoothstep(shadowEdge-penumbra,shadowEdge+penumbra,p.x);
 col*=1.-shadow*(.22*exp(-3.*p.x)+.39*occlusion);
 col+=.045*(1.-k)*exp(-95.*abs(p.x-.137));
 // Paper folded over the lower outside corner, in page coordinates.
 float cornerDistance=1.-p.x+1.66*p.y;
 float flap=fold*(1.-k);
 col*=1.-flap*.38*exp(-56.*abs(cornerDistance-.128));
 vec3 underside=mix(vec3(.49,.42,.78),vec3(.95,.95,1.),smoothstep(.05,.125,cornerDistance));
 col=mix(col,underside,flap*(1.-smoothstep(.115,.121,cornerDistance)));
 gl_FragColor=vec4(col,1.);
}`;
function surface() {
  const geometry = new T.PlaneGeometry(1, 1, 42, 14);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader,
    fragmentShader: printShader,
    uniforms: {
      front: { value: null },
      back: { value: null },
      cover: { value: 0 },
      light: { value: 0 },
      time: { value: 0 },
      shadow: { value: 0 },
      shadowEdge: { value: -1 },
      stamp: { value: 0 },
      fold: { value: 0 },
    },
  });
  const mesh = new T.Mesh(geometry, mat);
  mesh.frustumCulled = false;
  // Integrate the direction of each strip so the length of the sheet stays constant.
  function bend(t: number, height: number, corner: number, board = false) {
    const pos = geometry.attributes.position;
    const arch = Math.sin(t * Math.PI);
    for (let j = 0; j <= 14; j++) {
      const v = j / 14 - 0.5;
      let x = 0,
        z = 0.025;
      for (let i = 0; i <= 42; i++) {
        const u = i / 42;
        if (i) {
          const slope = board ? 0 : 0.52 * Math.exp(-u * 8) - 0.062;
          const a =
            t * Math.PI +
            slope * Math.cos(Math.PI * t) +
            arch *
              (board
                ? 0
                : (0.54 - u) * 1.62 +
                  corner * v * (0.38 + u * 1.14) +
                  0.24 * Math.cos(t * Math.PI) * Math.sin(u * Math.PI));
          x += Math.cos(a) / 42;
          z += Math.sin(a) / 42;
        }
        pos.setXYZ(j * 43 + i, x, -v * height, z);
      }
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return { mesh, bend, u: mat.uniforms };
}
export function createBook(
  canvas: HTMLCanvasElement,
  view: PassportView,
  spreads: Spread[],
  art: Art,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !lowPower(),
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(20, 1, 0.1, 32);
  const distance = 6.4;
  cam.position.z = distance;
  const sky = new T.BufferGeometry();
  const coords = cloudSeeds().slice(0, 3 * 188);
  for (let i = 0; i < coords.length; i += 3) {
    coords[i] = (coords[i] - 0.5) * 4.2;
    coords[i + 1] = (coords[i + 1] - 0.5) * 4.2;
    coords[i + 2] = -1 - coords[i + 2] * 3;
  }
  sky.setAttribute("position", new T.BufferAttribute(coords, 3));
  const starlight = new T.PointsMaterial({
    color: 0xb4eaff,
    size: 0.013,
    transparent: true,
    opacity: 0.57,
    depthWrite: false,
  });
  const skyfield = new T.Points(sky, starlight);
  scene.add(skyfield);
  const book = new T.Group();
  scene.add(book, new T.HemisphereLight(0xfffaff, 0x8981d9, 2));
  const lamp = new T.DirectionalLight(0xe0ffff, 2.5);
  lamp.position.set(-2, 4, 6);
  scene.add(lamp);
  const cache = new Map<string, T.CanvasTexture>();
  function print(index: number, side: "left" | "right" | "cover") {
    const key = index + side;
    let tex = cache.get(key);
    if (!tex) {
      tex = new T.CanvasTexture(
        page(view, spreads[Math.max(0, index)], side, art, true),
      );
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      cache.set(key, tex);
    } else {
      cache.delete(key);
      cache.set(key, tex);
    }
    return tex;
  }
  const left = surface(),
    right = surface(),
    leaf = surface();
  book.add(left.mesh, right.mesh, leaf.mesh);
  // The rigid binding pivots with the cover. Only its edges are exposed.
  const rim = new T.Group();
  const binding = new T.MeshStandardMaterial({
    color: 0x6643aa,
    metalness: 0.28,
    roughness: 0.45,
  });
  for (const y of [-0.5, 0.5]) {
    const edge = new T.Mesh(
      new RoundedBoxGeometry(1.014, 0.018, 0.041, 2, 0.008),
      binding,
    );
    edge.position.set(0.5, y, 0);
    rim.add(edge);
  }
  const outer = new T.Mesh(
    new RoundedBoxGeometry(0.018, 1, 0.041, 2, 0.008),
    binding,
  );
  outer.position.x = 1;
  rim.add(outer);
  book.add(rim);
  function stack(sign: number) {
    const block = new T.Group();
    const board = new T.Mesh(
      new RoundedBoxGeometry(1.035, 1, 0.046, 3, 0.02),
      new T.MeshStandardMaterial({ color: 0x432885, metalness: 0.36 }),
    );
    board.position.set(0.511 * sign, 0, -0.11);
    block.add(board);
    for (let i = 0; i < 7; i++) {
      const edge = new T.Mesh(
        new RoundedBoxGeometry(1.006, 1, 0.017, 2, 0.008),
        new T.MeshStandardMaterial({ color: i % 2 ? 0xb9bde7 : 0xefeaff }),
      );
      edge.position.set(sign * (0.5 - 0.0017 * i), 0, -0.081 + i * 0.014);
      block.add(edge);
    }
    book.add(block);
    return block;
  }
  const l = stack(-1),
    r = stack(1);
  const spine = new T.Mesh(
    new T.CylinderGeometry(0.072, 0.072, 1, 24),
    new T.MeshStandardMaterial({ color: 0x3e267d, roughness: 0.38 }),
  );
  spine.position.z = -0.054;
  book.add(spine);
  const globe = new T.Group();
  const planet = new T.Mesh(
    new T.SphereGeometry(0.274, 56, 36),
    new T.ShaderMaterial({
      uniforms: { tone: { value: new T.Color() }, variant: { value: 0 } },
      vertexShader: `varying vec3 n,q;void main(){q=normal;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 n,q;uniform vec3 tone;uniform float variant;
 void main(){
 vec3 N=normalize(n);
 float f=sin(q.x*9.+sin(7.*q.z)+variant)+.45*sin(21.*q.x+q.y*6.+q.z*15.);
 float stria=sin(42.*q.y+f*2.+sin(q.z*6.));
 float l=dot(N,normalize(vec3(-.6,.76,.5)));
 float rim=pow(1.-abs(N.z),2.6);
 vec3 ice=mix(tone,vec3(.51,.98,1.),smoothstep(-.7,.8,stria+f*.56)*.7);
 vec3 c=mix(vec3(.05,.019,.22),ice,smoothstep(-.36,1.,l));
 c+=rim*vec3(.42,.83,1.)+pow(max(0.,l),18.)*.35;
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  globe.add(planet);
  for (const radius of [0.34, 0.354, 0.384]) {
    const orbital = new T.Mesh(
      new T.TorusGeometry(radius, radius === 0.354 ? 0.009 : 0.003, 6, 96),
      new T.MeshBasicMaterial({
        color: radius === 0.354 ? 0xafffff : 0xf7c9ff,
      }),
    );
    orbital.rotation.set(1.26, -0.33, -0.15);
    globe.add(orbital);
  }
  const moon = new T.Mesh(
    new T.IcosahedronGeometry(0.036, 1),
    new T.MeshStandardMaterial({ color: 0xcfff42, emissive: 0x759f10 }),
  );
  globe.add(moon);
  book.add(globe);
  // All points orbit in a single draw call. The seed attributes stay on the GPU.
  const dust = new T.BufferGeometry();
  dust.setAttribute("position", new T.BufferAttribute(cloudSeeds(), 3));
  const shimmer = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: { value: 0 }, pulse: { value: 0 }, size: { value: 1 } },
    vertexShader: `
    uniform float clock,pulse,size;
    varying vec3 tint;
    void main(){
      float r=pow(position.x,.72);
      float seed=position.z;
      float burst=sin(3.14159*pow(1.-pulse,.46));
      float t=clock*.52;
      float a=2.0944*floor(position.y*3.)+5.*r+seed*1.45+t*(1.4-.55*r);
      a+=.38*sin(3.*r-t*2.+seed)+burst*(position.y-.5)*4.;
      float radius=.304*r+burst*(.11+.09*seed)*(1.-.72*r);
      float h=(fract(position.y*3.)-.5)*.16+.043*sin(3.*a+2.*t);
      vec3 q=vec3(radius*cos(a),h,radius*sin(a));
      float tilt=.58+.21*sin(t*1.3);
      q.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*q.yz;
      q.xy=mat2(.921,.389,-.389,.921)*q.xy;
      float flash=.65+.35*sin(seed*70.+t*5.);
      tint=mix(vec3(.13,.82,1.),vec3(1.,.23,.83),smoothstep(-.6,.8,sin(a+t+seed)));
      tint=mix(tint,vec3(.84,1.,1.),pow(seed,5.))*(.55+.55*flash);
      gl_PointSize=max(1.5,size*(.014+.035*pow(fract(seed*57.),7.))*(.75+.55*flash));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
    fragmentShader: `
    varying vec3 tint;
    void main(){
      float d=length(gl_PointCoord-.5)*2.;
      float opacity=.65*exp(-10.*d*d)+.14*exp(-3.*d*d);
      gl_FragColor=vec4(tint,opacity);
    }`,
  });
  const cloud = new T.Points(dust, shimmer);
  cloud.frustumCulled = false;
  book.add(cloud);
  let ratio = 0,
    width = 0,
    previous = "",
    rotation = 0,
    appeared = 0,
    lastPage = -2;
  function frame(state: Pose, time: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (width !== w || ratio !== h / w) {
      width = w;
      ratio = h / w;
      renderer.setPixelRatio(pixels(w, h));
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.fov = T.MathUtils.radToDeg(2 * Math.atan((1.11 * ratio) / distance));
      cam.updateProjectionMatrix();
      previous = "";
    }
    const { from, to, progress, corner, yaw, pitch, spin, light } = state;
    const turn = from !== to;
    const cover = from < 0 || to < 0;
    const opened = cover
      ? from < 0
        ? to < 0
          ? 0
          : progress
        : 1 - progress
      : 1;
    const forward = to > from;
    const phase = forward ? progress : 1 - progress;
    const lift = turn ? Math.sin(progress * Math.PI) : 0;
    const focus =
      T.MathUtils.smoothstep(1 - state.focus, 0, 0.25) *
      T.MathUtils.smoothstep(state.focus, 0, 0.38) *
      Math.max(0, 1 - progress * 6);
    skyfield.rotation.z = time * 0.008;
    skyfield.position.set(-yaw * 0.22, -pitch * 0.1, 0.46 * lift);
    lamp.position.x = -3 + light * 2;
    const height = mix(1.55, Math.min(1.71, ratio * 1.85), opened);
    // Pull back to make room for the raised fore-edge. Follow the hinge when opening.
    cam.position.z =
      distance +
      lift * (cover ? 1.36 : 0.94) +
      0.24 * (1 - opened) -
      0.37 * focus;
    const travel =
      (from < 0 ? 0 : from) * (1 - progress) + Math.max(0, to) * progress;
    const fraction = travel / Math.max(1, spreads.length - 1);
    l.scale.z = 0.48 + 0.62 * fraction;
    r.scale.z = 1.1 - 0.62 * fraction;
    const scale = mix(Math.min(1.43, ratio * 1.18), 1, opened);
    const shut = 1 - opened;
    const a = forward ? from : to,
      b = forward ? to : from;
    book.scale.setScalar(scale);
    book.rotation.set(
      -0.105 + pitch * 0.14 - 0.085 * lift,
      -0.285 * shut +
        yaw * (0.105 + 0.895 * shut) +
        0.045 * lift * (forward ? 1 : -1),
      0.056 * shut,
    );
    book.position.set(
      -0.5 *
        scale *
        (1 - T.MathUtils.smoothstep(opened, 0.18, 0.97)) *
        Math.cos(book.rotation.y),
      shut * 0.019 * Math.sin(time * 1.6),
      0.5 * scale * shut * Math.sin(book.rotation.y),
    );
    rim.visible = cover;
    rim.position.z = 0.061;
    rim.scale.y = height;
    rim.rotation.y = -Math.PI * opened;
    spine.scale.y = height;
    for (const block of [l, r]) block.scale.y = height + 0.008;
    l.visible = left.mesh.visible = !cover;
    leaf.mesh.visible = turn || cover;
    const stamp = spreads[Math.max(0, b)].planet;
    const key = [a, b, turn, height, cover].join("/");
    const refresh = key !== previous;
    if (refresh) {
      previous = key;
      if (!cover) {
        left.u.fold.value = 1;
        left.bend(1, height, 0);
        left.u.back.value = print(a, "left");
      }
      right.u.fold.value = b < spreads.length - 1 ? 1 : 0;
      right.bend(0, height, 0);
      right.u.front.value = print(Math.max(b, 0), "right");
      right.u.stamp.value = stamp?.visited ? 1 : 0;
      if (turn || cover) {
        leaf.u.front.value = cover ? print(-1, "cover") : print(a, "right");
        leaf.u.back.value = print(Math.max(b, 0), "left");
        leaf.u.cover.value = cover ? 1 : 0;
        leaf.u.fold.value = 1;
        leaf.u.stamp.value = !cover && spreads[a]?.planet?.visited ? 1 : 0;
      }
      while (cache.size > 7) {
        const first = cache.keys().next().value!;
        cache.get(first)!.dispose();
        cache.delete(first);
      }
    }
    if (turn || (cover && refresh)) {
      leaf.bend(turn ? phase : 0, height, corner, cover);
      leaf.mesh.position.z = cover ? 0.036 : 0.009;
    }
    const projectedEdge = Math.cos(Math.PI * phase) + 0.38 * lift;
    right.u.shadowEdge.value = projectedEdge;
    left.u.shadowEdge.value = -projectedEdge;
    for (const face of [left, right, leaf]) {
      face.u.time.value = time;
      face.u.light.value = light + 0.09 * Math.sin(time * 0.89);
      face.u.shadow.value = face === leaf ? 0 : lift;
    }
    if (lastPage !== from) {
      appeared = time;
      lastPage = from;
    }
    const rise = Math.min(1, (time - appeared) * 2.2);
    const pop = turn
      ? Math.max(0, 1 - progress * 7)
      : 1 + 2.5 * (rise - 1) ** 3 + 1.5 * (rise - 1) ** 2;
    const dest = spreads[from]?.planet;
    globe.visible = !!dest?.visited && pop > 0;
    if (dest && globe.visible) {
      planet.material.uniforms.tone.value.set(dest.color).convertLinearToSRGB();
      planet.material.uniforms.variant.value = from * 1.6;
      rotation = time * 0.21 + spin;
      globe.position.set(
        -0.48 + 0.18 * focus,
        -0.034 * height - 0.028 - 0.037 * focus,
        0.28 * pop + 0.055 + 0.57 * focus,
      );
      globe.scale.setScalar(pop * (0.94 + 0.61 * focus));
      globe.rotation.z = 0.15 * Math.sin(time * 0.58);
      planet.rotation.y = rotation;
      moon.position.set(
        0.388 * Math.cos(rotation * 3),
        0.132 * Math.sin(rotation * 3),
        0.32 * Math.sin(rotation * 3),
      );
    }
    cloud.visible = from === 0 && pop > 0;
    if (cloud.visible) {
      cloud.position.set(0.47, 0.08 * height - 0.034, 0.344 * pop + 0.07);
      cloud.scale.setScalar(pop * 0.93);
      shimmer.uniforms.clock.value = time;
      shimmer.uniforms.pulse.value = state.pulse;
      shimmer.uniforms.size.value = (canvas.width / 2.22) * pop;
    }
    renderer.render(scene, cam);
  }
  function dispose() {
    cache.forEach((tex) => tex.dispose());
    sky.dispose();
    starlight.dispose();
    dust.dispose();
    shimmer.dispose();
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    renderer.dispose();
  }
  return {
    frame,
    dispose,
    renderer,
    invalidate() {
      width = 0;
    },
  };
}
