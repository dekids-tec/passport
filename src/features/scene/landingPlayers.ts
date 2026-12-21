import * as T from "three";

// Both rigs pivot at the soles so the anticipation never lifts their feet.
export function companion(bird: boolean) {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group();
  root.add(body);
  body.add(head);
  const sphere = new T.SphereGeometry(1, 22, 16);
  function paint(color: number) {
    return new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.16,
      roughness: 0.32,
    });
  }
  const coat = paint(bird ? 0xff4281 : 0x90ef32),
    cream = paint(0xfff3ce),
    accent = paint(bird ? 0xffb513 : 0x00bbac);
  const black = paint(0x100935),
    white = paint(0xffffff);
  const coral = paint(0xff6284);
  function oval(
    parent: T.Group,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(sphere, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  const eyes: T.Group[] = [],
    fins: T.Group[] = [];
  if (bird) {
    // Piko: crested puffin, heart-shaped facial mask, layered wings.
    head.position.y = 1.23;
    oval(body, coat, 0, 0.73, 0, 0.69, 0.64, 0.57);
    oval(body, cream, 0, 0.61, 0.27, 0.56, 0.48, 0.37);
    oval(head, coat, 0, 0.05, 0, 0.78, 0.74, 0.65);
    for (const sign of [-1, 1]) {
      oval(head, cream, 0.254 * sign, -0.035, 0.44, 0.39, 0.411, 0.229);
      oval(body, accent, 0.31 * sign, 0.113, 0.19, 0.24, 0.113, 0.34);
      const wing = new T.Group();
      body.add(wing);
      wing.position.set(sign * 0.57, 0.96, 0);
      for (let i = 0; i < 3; i++) {
        const f = oval(
          wing,
          i === 2 ? accent : coat,
          sign * (0.09 + i * 0.1),
          -0.23 + i * 0.115,
          0.04 - i * 0.096,
          0.16,
          0.405,
          0.17,
        );
        f.rotation.z = sign * (0.37 + i * 0.32);
      }
      fins.push(wing);
    }
    oval(head, accent, 0, -0.102, 0.726, 0.202, 0.105, 0.192);
    oval(head, accent, 0, -0.193, 0.713, 0.145, 0.075, 0.14);
    for (let i = -1; i <= 1; i++) {
      const crest = oval(
        head,
        i ? coat : accent,
        i * 0.13,
        0.805,
        -0.09,
        0.118,
        i ? 0.235 : 0.346,
        0.109,
      );
      crest.rotation.z = -0.55 * i;
      crest.rotation.x = -0.46;
    }
  } else {
    // Zumi: broad axolotl, three pairs of external gills and four paws.
    head.position.y = 0.995;
    oval(body, coat, 0, 0.46, -0.24, 0.721, 0.43, 0.85);
    oval(body, cream, 0, 0.435, 0.263, 0.55, 0.35, 0.445);
    oval(head, coat, 0, 0.045, 0, 0.933, 0.594, 0.694);
    oval(head, cream, 0, -0.147, 0.156, 0.81, 0.36, 0.593);
    for (const sign of [-1, 1]) {
      const gills = new T.Group();
      head.add(gills);
      gills.position.set(sign * 0.704, 0.02, -0.1);
      fins.push(gills);
      for (let j = -1; j <= 1; j++) {
        const leaf = oval(
          gills,
          accent,
          sign * (j ? 0.278 : 0.343),
          j * 0.266,
          0,
          0.124,
          0.354,
          0.095,
        );
        leaf.rotation.z = -sign * (Math.PI / 2 - j * 0.72);
      }
      for (const z of [-0.4, 0.38])
        oval(body, coat, sign * 0.49, 0.19, z, 0.208, 0.19, 0.236);
      const stalk = oval(
        head,
        accent,
        sign * 0.34,
        0.682,
        -0.086,
        0.041,
        0.247,
        0.041,
      );
      stalk.rotation.z = -sign * 0.37;
      oval(head, coat, sign * 0.421, 0.879, -0.09, 0.114, 0.114, 0.114);
    }
    const curve = new T.QuadraticBezierCurve3(
      new T.Vector3(-0.16, -0.085, 0.748),
      new T.Vector3(0, -0.254, 0.762),
      new T.Vector3(0.16, -0.085, 0.748),
    );
    head.add(new T.Mesh(new T.TubeGeometry(curve, 16, 0.022, 6), black));
    for (let j = 0; j < 3; j++)
      oval(
        head,
        accent,
        (j - 1) * 0.128,
        0.325 + (j % 2) * 0.07,
        0.58,
        0.038,
        0.038,
        0.039,
      );
  }
  for (const side of [-1, 1]) {
    const eye = new T.Group();
    head.add(eye);
    eyes.push(eye);
    eye.position.set(
      side * (bird ? 0.308 : 0.394),
      0.032,
      bird ? 0.659 : 0.646,
    );
    oval(eye, black, 0, 0, 0, 0.109, 0.145, 0.078);
    oval(eye, white, -0.028, 0.048, 0.068, 0.032, 0.034, 0.015);
    oval(eye, white, 0.032, -0.04, 0.071, 0.014, 0.014, 0.011);
    oval(
      head,
      coral,
      side * (bird ? 0.456 : 0.562),
      -0.143,
      bird ? 0.624 : 0.591,
      0.088,
      0.045,
      0.04,
    );
  }
  function pose(t: number, kick: number, look: number, height: number) {
    body.scale.y = 1 + 0.014 * Math.sin(t * 3) - 0.104 * kick;
    head.rotation.y = look * 0.39;
    head.rotation.x = -height * 0.24;
    head.rotation.z = 0.045 * Math.sin(t * 2) + 0.09 * kick;
    for (const eye of eyes) eye.scale.y = Math.sin(t * 1.87) > 0.993 ? 0.07 : 1;
    fins.forEach(
      (fin, i) =>
        (fin.rotation.z =
          (i ? 1 : -1) *
          (0.093 * Math.sin(4 * t) + kick * (bird ? 0.93 : 0.27))),
    );
  }
  return { root, pose };
}
