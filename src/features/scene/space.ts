import { lowPower } from "./frames";
import * as T from "three";

// Smooth value noise shared by the gas bands, cloud cover and nebula.
const noise = `
float hash(vec2 p) {
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noiseAt(vec2 p){
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float clouds(vec2 p){
 float sum=0.;
 for(int i=0;i<5;i++){
 sum+=noiseAt(p)*exp2(-float(i)-1.);
 p=mat2(1.7,1.2,-1.2,1.7)*p+7.;
 }
 return sum;
}`;

function planet(radius: number, color: string, light: string, banded: boolean) {
  const globe = new T.Mesh(
    new T.SphereGeometry(radius, lowPower() ? 36 : 80, lowPower() ? 24 : 56),
    new T.ShaderMaterial({
      uniforms: {
        base: { value: new T.Color(color).convertLinearToSRGB() },
        highlight: { value: new T.Color(light).convertLinearToSRGB() },
        banded: { value: banded },
      },
      vertexShader: `
 varying vec3 p,n,view;
 void main(){
 p=normal;
 n=normalMatrix*normal;
 vec4 v=modelViewMatrix*vec4(position,1.);
 view=-v.xyz;
 gl_Position=projectionMatrix*v;
 }`,
      fragmentShader:
        noise +
        `
 varying vec3 p,n,view;
 uniform vec3 base,highlight;
 uniform bool banded;
 void main(){
 vec3 N=normalize(n);
 vec2 uv=p.xy+p.z*.38;
 float vapor=clouds(uv*4.);
 float terrain=clouds(uv*9.+vapor*3.);
 float detail=banded?clouds(vec2(p.x*2.,p.y*38.+vapor*4.)):smoothstep(.36,.68,terrain);
 vec3 pigment=mix(base,highlight,detail);
 pigment+=.32*smoothstep(.58,.76,clouds(uv*14.+terrain*4.));
 float sun=dot(N,normalize(vec3(-.8,.72,.34)));
 float edge=1.-max(0.,dot(N,normalize(view)));
 vec3 rgb=mix(vec3(.035,.012,.11),pigment,smoothstep(-.4,.9,sun));
 rgb+=pow(edge,3.)*highlight*.8+pow(edge,9.)*.55;
 gl_FragColor=vec4(rgb,1.);
 }`,
    }),
  );
  if (banded) {
    const rings = new T.Mesh(
      new T.RingGeometry(radius * 1.22, radius * 1.87, 160),
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        uniforms: { radius: { value: radius } },
        vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;uniform float radius;
 void main(){float r=length(v)/radius;float stripe=.5+.2*sin(123.*r)+.16*sin(360.*r);
 gl_FragColor=vec4(1.,.72,.54,stripe*smoothstep(.01,.025,abs(r-1.6)));}`,
      }),
    );
    rings.rotation.set(1.33, -0.35, 0);
    globe.add(rings);
  }
  return globe;
}

export function createSpace() {
  const group = new T.Group();
  const sky = new T.Mesh(
    new T.SphereGeometry(220, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noise +
        `
 varying vec3 d;
 void main(){
 vec2 p=normalize(d).xy;
 float haze=clouds(p*5.+3.);
 float vein=exp(-4.*abs(p.y-.46*p.x+.25-haze*.48));
 vec3 sky=vec3(.014,.006,.067)+vec3(.21,.043,.39)*haze;
 sky+=vein*mix(vec3(.05,.47,1.),vec3(.87,.12,.73),smoothstep(-.6,.6,p.x))*haze*haze;
 gl_FragColor=vec4(sky,1.);
 }`,
    }),
  );
  const ember = planet(7, "#bd2146", "#ffe796", true);
  const teal = planet(5.5, "#0652b1", "#5affc9", false);
  const origin = planet(22, "#4111a9", "#72edff", false);
  const violet = planet(3, "#811aaa", "#ff99db", false);
  group.add(sky, ember, teal, origin, violet);
  const stars = new T.BufferGeometry();
  const positions = [];
  const small = lowPower();
  for (let i = 0; i < (small ? 2100 : 7000); i++) {
    positions.push(
      (Math.random() - 0.5) * 160,
      (Math.random() - 0.5) * 120,
      -Math.random() * 178,
    );
  }
  stars.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  group.add(
    new T.Points(
      stars,
      new T.PointsMaterial({ size: 0.085, color: 0xe6ebff, fog: false }),
    ),
  );
  const streaks = [];
  for (let i = 0; i < (small ? 440 : 1600); i++) {
    const angle = i * 2.4,
      r = 3 + Math.random() * 22,
      z = -Math.random() * 158;
    const x = Math.cos(angle) * r,
      y = Math.sin(angle) * r;
    streaks.push(x, y, z, x, y, z + Math.random() * 2.5);
  }
  const lines = new T.BufferGeometry();
  lines.setAttribute("position", new T.Float32BufferAttribute(streaks, 3));
  const trails = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({
      color: 0x8ecaff,
      fog: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  group.add(trails);
  return {
    group,
    planets: { origen: origin, ambar: ember, marea: teal, aura: violet },
    trails,
    update(seconds: number, aspect: number, z: number) {
      const spread = T.MathUtils.clamp(aspect, 0.72, 1.5);
      sky.position.z = z;
      ember.position.set(-13 * spread, 5, -43);
      teal.position.set(12 * spread, -3, -72);
      violet.position.set(10 * spread, 7, -102);
      origin.position.set(-2, 3, -152);
      origin.rotation.y = seconds * 0.09;
      teal.rotation.y = -seconds * 0.2;
      trails.material.opacity =
        0.12 + 0.5 * T.MathUtils.smoothstep(seconds, 6.3, 8.6);
    },
  };
}
