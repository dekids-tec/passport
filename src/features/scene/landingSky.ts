import * as T from "three";

// Polar light above the frozen lake. The same moving sky follows the orbital camera.
export function canopy() {
  const sky = new T.Mesh(
    new T.SphereGeometry(184, 32, 18),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, chapter: { value: 0 } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;
 uniform float time,chapter;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(ray);
 vec2 p=d.xy*1.75;
 float t=time*.07;
 float cold=1.-smoothstep(.15,.9,chapter);
 float arc=.2+.31*sin(p.x*2.+t)+.22*cos(p.x*3.-chapter*2.);
 float a=p.y-arc;
 vec2 uv=vec2(p.x+t,a)*4.;
 float nebula=.55*n(uv)+.27*n(uv*2.5)+.12*n(uv*6.)+.06*n(uv*13.);
 float haze=exp(-abs(a+.31*(nebula-.5))*3.6);
 vec3 base=mix(vec3(.027,.012,.108),vec3(.118,.04,.32),nebula);
 vec3 aurora=mix(vec3(.15,.015,.83),vec3(.05,.93,1.),.5+.5*sin(p.x*4.+t+chapter*1.8));
 float curtains=n(vec2((p.x+p.y*.32)*78.+time*.14,p.y*1.7));
 base+=aurora*haze*(.12+nebula*nebula*1.62)*(.8+.2*curtains);
 base+=vec3(.75,.16,.9)*pow(haze,3.)*nebula*.57;
 base+=cold*vec3(.28,.41,.8)*exp(-10.*abs(p.y));
 base+=vec3(.04,.43,.64)*smoothstep(3.3,4.,chapter)*haze;
 gl_FragColor=vec4(base,1.);
 }`,
    }),
  );
  sky.renderOrder = -20;
  return sky;
}

export function portal() {
  const group = new T.Group();
  const dial = new T.Mesh(
    new T.PlaneGeometry(7, 7),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { time: { value: 0 }, energy: { value: 0 } },
      vertexShader: `varying vec2 point;void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 point;uniform float time,energy;
 void main(){
 float r=length(point);float a=atan(point.y,point.x)+time*.16;
 float u=abs(r-1.94-energy*.23);
 float tick=smoothstep(.83,.96,cos(120.*a))*step(2.08,r)*step(r,2.13);
 float beam=pow(max(0.,cos(a*3.)),14.);
 vec3 hue=mix(vec3(.25,.88,1.),vec3(.71,.28,1.),.5+.5*sin(2.*a));
 float glow=exp(-u*5.)*.2+exp(-u*46.)*.46+exp(-u*144.)*1.2;
 float fine=exp(-abs(r-2.22)*155.)*smoothstep(-.1,.1,sin(a*5.));
 float bloom=exp(-u*2.8)*beam*.62;
 gl_FragColor=vec4(hue*(glow+fine*.78+tick*.56+bloom),1.);
 }`,
    }),
  );
  group.add(dial);
  const crystals = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 facet;varying vec3 p;
 void main(){p=position;facet=normalMatrix*mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 facet;varying vec3 p;
 void main(){
 vec3 n=normalize(facet);
 vec3 refracted=refract(vec3(0.,0.,-1.),n,.73);
 float light=dot(n,normalize(vec3(-.45,1.,.31)));
 vec3 hue=mix(vec3(.16,.035,.46),vec3(.32,.96,1.),.5+.5*light);
 hue+=vec3(.45,.18,.4)*smoothstep(.25,.98,p.y);
 hue+=.42*pow(abs(sin(9.*refracted.y+2.*p.y)),10.);
 gl_FragColor=vec4(hue,1.);
 }`,
    }),
    32,
  );
  const pose = new T.Object3D();
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4,
      r = 2.34 + (i % 7) * 0.25,
      b = i % 6 === 0 ? 0.17 : 0.045;
    pose.position.set(
      r * Math.cos(a),
      r * Math.sin(a),
      Math.sin(i * 17.2) * 1.9,
    );
    pose.rotation.set(0.32, a, a * 0.72);
    pose.scale.set(b, b * (1.4 + (i % 3)), b);
    pose.updateMatrix();
    crystals.setMatrixAt(i, pose.matrix);
  }
  group.add(crystals);
  const burst = new T.InstancedMesh(
    new T.OctahedronGeometry(0.055),
    new T.MeshBasicMaterial({ color: 0xddffff }),
    46,
  );
  group.add(burst);
  return {
    group,
    update(t: number, age: number) {
      dial.material.uniforms.time.value = t;
      dial.material.uniforms.energy.value = Math.sin(
        Math.PI * Math.min(age, 1),
      );
      crystals.rotation.z = t * 0.088;
      crystals.rotation.y = 0.17 * Math.sin(t * 0.32);
      burst.visible = age < 1.16;
      if (!burst.visible) return;
      for (let i = 0; i < burst.count; i++) {
        const a = i * 2.4,
          speed = 1.35 + (i % 9) * 0.28,
          r = 0.75 + speed * age;
        pose.position.set(
          Math.sin(a) * r,
          Math.cos(a) * r + age * 1.35 - age * age,
          1 + 0.34 * Math.sin(a * 4),
        );
        pose.rotation.set(t, a, -a);
        pose.scale.setScalar(Math.max(0, 1 - age / 1.16));
        pose.scale.y *= 3;
        pose.updateMatrix();
        burst.setMatrixAt(i, pose.matrix);
      }
      burst.instanceMatrix.needsUpdate = true;
    },
  };
}
