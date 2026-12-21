import { passport } from "./landingPassport";
import * as T from "three";
import { createDeki } from "./model";

type Actor = ReturnType<typeof createDeki>;
import { companion } from "./landingPlayers";
import { pitch, floor } from "./landingPitch";
function pose(actor: Actor, t: number, wave: number, blink = false) {
  const closed = blink || Math.sin(t * 2.24) > 0.992;
  for (const { eye, glint, shine } of actor.eyes) {
    eye.scale.y = closed ? 0.022 : 0.144;
    glint.visible = shine.visible = !closed;
  }
  actor.arms.forEach((arm, i) => {
    const lift = i === 1 ? wave : Math.max(0, wave - 1);
    arm.rotation.z =
      (i === 1 ? 1 : -1) *
      (0.85 + 0.12 * Math.sin(t * 3) + lift * (1.23 + 0.44 * Math.sin(t * 8)));
    arm.position.y = -0.18 + 0.36 * lift;
  });
}
function luminous(color: number) {
  return new T.MeshBasicMaterial({
    color,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
}
export function cast(sharp: boolean) {
  const group = new T.Group(),
    host = createDeki(sharp);
  group.add(host.body);
  function prepare() {
    const piko = companion("water", sharp),
      zumi = companion("mist", sharp),
      field = pitch();
    group.add(piko.root, zumi.root, field.group);
    field.group.visible = piko.root.visible = zumi.root.visible = false;
    return { piko, zumi, field };
  }
  let team: ReturnType<typeof prepare> | undefined;
  function warm() {
    team ??= prepare();
  }
  const coin = new T.Group();
  const metal = new T.ShaderMaterial({
    vertexShader: `varying vec3 local;varying vec3 norm;void main(){local=position;norm=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 local;varying vec3 norm;void main(){
 float u=local.x+local.z*.55+norm.x*1.75;
 vec3 iridescence=.7+.29*cos(vec3(.3,2.,4.)+u*4.);
 vec3 c=mix(vec3(.15,.82,.96),iridescence,.81);
 c+=.19*pow(abs(cos(u*6.)),14.)+.11*sin(local.z*160.);
 gl_FragColor=vec4(c*(.52+.48*abs(norm.z)),1.);
 }`,
  });
  const plate = new T.Mesh(new T.CylinderGeometry(0.77, 0.77, 0.14, 6), metal);
  plate.rotation.x = Math.PI / 2;
  const seal = new T.Mesh(
    new T.TorusGeometry(0.44, 0.025, 8, 64),
    luminous(0xffffff),
  );
  const path = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      r = i % 2 ? 0.09 : 0.35;
    path.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  path.closePath();
  const star = new T.Mesh(
    new T.ShapeGeometry(path),
    new T.MeshBasicMaterial({ color: 0x2b1272, side: T.DoubleSide }),
  );
  star.position.z = seal.position.z = 0.082;
  coin.add(plate, star, seal);
  const rim = new T.Mesh(
    new T.TorusGeometry(0.9, 0.012, 6, 96),
    luminous(0xc4ff3b),
  );
  coin.add(rim);
  const folio = passport();
  folio.book.add(coin);
  group.add(folio.book);
  const heartPath = new T.Shape();
  heartPath.moveTo(0, -0.43);
  heartPath.bezierCurveTo(-1, 0.21, -0.31, 0.73, 0, 0.32);
  heartPath.bezierCurveTo(0.31, 0.73, 1, 0.21, 0, -0.43);
  const heart = new T.Mesh(
    new T.ExtrudeGeometry(heartPath, {
      depth: 0.075,
      bevelThickness: 0.04,
      bevelSize: 0.032,
      bevelSegments: 3,
    }),
    new T.MeshStandardMaterial({
      color: 0xff67b7,
      emissive: 0xc31e66,
      roughness: 0.23,
    }),
  );
  group.add(heart);
  const light = new T.PointLight(0x98ffff, 7, 6);
  light.position.set(1, 2, 3);
  // The field is loaded later. Keep its light in the same shader variant.
  const fieldLight = new T.PointLight(0xfff1ca, 0, 10);
  group.add(light, fieldLight);
  const smooth = T.MathUtils.smootherstep;
  function update(
    t: number,
    dt: number,
    p: number,

    age: number,
    x: number,
    y: number,
  ) {
    const play = 1 - smooth(Math.abs(p - 1), 0.05, 0.65),
      show = 1 - smooth(Math.abs(p - 2), 0.04, 0.6);
    const race = 1 - smooth(Math.abs(p - 3), 0.02, 0.66),
      home = smooth(p, 3.42, 3.95);
    const u = Math.min(age / 1.24, 1),
      tap = Math.sin(Math.PI * u),
      jump = 4 * u * (1 - u),
      spin = smooth(u, 0.05, 0.89) * Math.PI * 2;
    const hero = host.body;
    hero.position.set(
      -0.58 * show + 0.33 * race * Math.sin(4 * t) * tap,
      0.07 * Math.sin(t * 2.2) -
        0.43 * play +
        jump * (0.69 - 0.4 * home) +
        0.18 * race * Math.sin(t * 2.5),
      0.24 * race,
    );
    hero.rotation.set(
      y * 0.26 - 0.24 * race,
      x * 0.61 +
        0.14 * Math.sin(t * 1.72) +
        0.42 * show +
        spin * (p < 0.55 || race > 0.5 ? 1 : 0),
      0.06 * Math.sin(t * 2.4) + tap * 0.21 + race * 0.24,
    );
    const squash = 0.13 * Math.sin(u * Math.PI * 4) * tap;
    hero.scale.set(1 + squash, 1 - squash, 1);
    pose(
      host,
      t,
      1 - 0.74 * play - 0.68 * home + tap * 0.5,
      home > 0.7 && tap > 0.6,
    );
    fieldLight.intensity = play > 0.01 ? 13 : 0;
    if (play > 0.01) warm();
    if (team) {
      const { field, piko, zumi } = team;
      field.update(dt, play > 0.01);
      if (play > 0.01) {
        field.group.position.y = floor - 6 * (1 - play);
        fieldLight.position.set(-2, field.group.position.y + 5, 3);
        const ball = field.ball;
        const kick = field.pulse(0);
        const blend = T.MathUtils.lerp;
        hero.scale.y = blend(hero.scale.y, 1 - 0.12 * kick, play);
        hero.position.y = blend(
          hero.position.y,
          floor + 1.116 * hero.scale.y,
          play,
        );
        hero.position.z = blend(hero.position.z, -0.56, play);
        hero.rotation.set(
          blend(hero.rotation.x, (1 - ball.y) * 0.086, play),
          blend(hero.rotation.y, 0.21 * ball.x, play),
          hero.rotation.z * (1 - play),
        );
        [piko, zumi].forEach((actor, i) => {
          const side = i ? 1 : -1;
          actor.root.visible = play > 0.01;
          actor.root.position.set(
            side * (2.46 + 1.7 * (1 - play)),
            field.group.position.y,
            0.26,
          );
          actor.root.rotation.y = -side * 0.38;
          actor.pose(
            t + i,
            field.pulse(side),
            T.MathUtils.clamp((ball.x - side * 2.46) * 0.33, -1, 1),
            ball.y - 1,
          );
        });
      } else {
        piko.root.visible = zumi.root.visible = false;
      }
    }
    folio.book.visible = show > 0.01;
    folio.book.position.set(0.97, 0.39 + 0.09 * Math.sin(t * 2), 0.31);
    folio.book.rotation.set(
      0.12,
      -0.34 + 0.21 * Math.sin(t * 1.4),
      -0.15 + 0.07 * Math.cos(t),
    );
    folio.book.scale.setScalar(show * 0.95);
    coin.position.set(0.045 - 0.36 * tap, 0.09 * tap, 0.245 + tap * 0.92);
    coin.rotation.set(0.12 * tap, spin, 0.16 * Math.sin(t));
    coin.scale.setScalar(0.52 + tap * 0.35);
    heart.visible = home > 0.01;
    heart.scale.setScalar(home * (0.7 + 0.34 * tap + 0.04 * Math.sin(t * 6)));
    heart.position.copy(hero.position);
    heart.position.y -= 0.51 - 0.2 * tap;
    heart.position.z += 1.1;
    heart.rotation.y = Math.sin(t * 2) * 0.22;
  }
  return {
    group,
    host: host.body,
    update,
    warm,
    aim: (side: number) => team?.field.aim(side),
    direct: (side: number) => team?.field.kick(side),
    dispose: folio.dispose,
  };
}
