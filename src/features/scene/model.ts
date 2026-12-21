import * as T from "three";

function jelly(tint: string) {
  return new T.ShaderMaterial({
    uniforms: {
      tint: {
        value: new T.Vector3(
          ...new T.Color(tint).convertLinearToSRGB().toArray(),
        ),
      },
    },
    vertexShader: `
 varying vec3 vNormal;
 void main(){
 vNormal=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `
 uniform vec3 tint;
 varying vec3 vNormal;
 void main(){
 vec3 n=normalize(vNormal);
 float edge=1.-abs(n.z);
 float light=dot(n,normalize(vec3(-.55,.75,.5)));
 vec3 base=mix(vec3(.12,.28,.84),tint,smoothstep(-.9,.55,light));
 base=mix(base,vec3(.89,1.,1.),.72*smoothstep(.42,1.,light));
 base+=vec3(.22,.08,.26)*smoothstep(.32,.85,-n.y);
 base=mix(base,vec3(.78,.6,1.),smoothstep(.15,.8,n.x)*.45);
 vec3 rim=mix(vec3(.41,1.,1.),vec3(1.,.82,.98),smoothstep(-.45,.35,n.x));
 base=mix(base,rim,smoothstep(.19,.84,edge)*.86);
 base+=.12*pow(edge,4.);
 float shine=distance(n.xy,vec2(-.38,.69))*2.;
 base+=.26*exp(-shine*shine*5.);
 base+=.38*(1.-smoothstep(.015,.055,abs(length((n.xy-vec2(.0,.02))*vec2(.93,1.))-.78)))*smoothstep(.4,.81,n.y);
 gl_FragColor=vec4(base,1.);
 }`,
  });
}

export function createDeki(sharp = false) {
  const body = new T.Group();
  const blue = jelly("#55dafa");
  const tips = jelly("#8582ff");
  const ink = new T.MeshBasicMaterial({ color: 0x101536 });
  const white = new T.MeshBasicMaterial({ color: 0xffffff });
  const detail = new T.SphereGeometry(1, 18, 12);
  const contours = sharp ? new T.SphereGeometry(1, 32, 22) : detail;
  function ball(
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const mesh = new T.Mesh(
      w === 1
        ? new T.SphereGeometry(1, sharp ? 72 : 36, sharp ? 48 : 24)
        : w >= 0.1
          ? contours
          : detail,
      material,
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    body.add(mesh);
    return mesh;
  }
  const core = ball(blue, 0, 0, 0, 1, 0.98, 0.89);
  const vertices = core.geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i);
    const width = 1.065 - 0.12 * y;
    vertices.setXYZ(
      i,
      vertices.getX(i) * width,
      y * (1.08 - 0.08 * y * y),
      vertices.getZ(i) * width,
    );
  }
  core.geometry.computeVertexNormals();
  const eyes = [],
    arms = [];
  for (const side of [-1, 1]) {
    const arm = ball(blue, side * 1.035, -0.18, -0.04, 0.18, 0.38, 0.225);
    arm.rotation.z = side * 0.72;
    arms.push(arm);
    ball(blue, side * 0.46, -0.91, 0.18, 0.32, 0.206, 0.36).rotation.z =
      side * 0.19;
    const ear = ball(
      tips,
      side * 0.196,
      1.066,
      -0.035,
      0.134,
      side === 1 ? 0.365 : 0.275,
      0.137,
    );
    ear.rotation.z = -side * 0.58;
    const eye = ball(ink, side * 0.367, 0.109, 0.887, 0.106, 0.144, 0.066);
    const shine = ball(
      white,
      side * 0.367 - 0.029,
      0.16,
      0.947,
      0.029,
      0.033,
      0.013,
    );
    const glint = ball(
      white,
      side * 0.367 + 0.037,
      0.074,
      0.949,
      0.012,
      0.012,
      0.008,
    );
    eyes.push({ eye, shine, glint });
    const blush = ball(
      new T.MeshBasicMaterial({
        color: 0xff9fc4,
        transparent: true,
        opacity: 0.7,
      }),
      side * 0.574,
      -0.056,
      0.808,
      0.112,
      0.051,
      0.035,
    );
    blush.rotation.y = side * 0.53;
    for (let i = 0; i < 3; i++) {
      ball(
        white,
        side * (0.569 + 0.057 * i),
        0.035 + (i % 2) * 0.044,
        0.791 - 0.041 * i,
        0.017,
        0.017,
        0.017,
      );
    }
  }
  const smile = new T.QuadraticBezierCurve3(
    new T.Vector3(-0.124, -0.056, 0.952),
    new T.Vector3(0, -0.219, 0.96),
    new T.Vector3(0.124, -0.056, 0.952),
  );
  body.add(new T.Mesh(new T.TubeGeometry(smile, 32, 0.022, 10, false), ink));
  for (const point of [smile.v0, smile.v2])
    ball(ink, point.x, point.y, point.z, 0.022, 0.022, 0.022);
  return { body, eyes, arms };
}
