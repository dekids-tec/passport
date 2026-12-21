import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { levels, limit, starsFor, type Status } from "./levels";
const physics = R.init();
export async function loadIceGame() {
  await physics;
  return createIceGame;
}

function createIceGame(
  surface: T.Group,
  canvas: HTMLCanvasElement,
  camera: T.PerspectiveCamera,
  body: T.Group,
  report: (state: Status) => void,
  level: number,
) {
  const arena = new T.Group();
  surface.add(arena);
  const world = new R.World({ x: 0, y: -18, z: 0 });
  world.createCollider(
    R.ColliderDesc.cuboid(22, 0.2, 22)
      .setTranslation(0, -0.2, 0)
      .setFriction(0.42),
  );
  const hero = world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 1, 4),
  );
  world.createCollider(R.ColliderDesc.ball(1.06).setRestitution(0.46), hero);
  const pos = new T.Vector3(0, 0, 4),
    velocity = new T.Vector3(),
    goal = new T.Vector3(),
    direction = new T.Vector3();
  const keys = new Set<string>();
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let pointer = -1,
    travel = false,
    hop = false;
  const ray = new T.Raycaster(),
    floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function aim(e: PointerEvent) {
    if (
      pointer !== e.pointerId ||
      finished ||
      (jumps === limit && landed === limit)
    )
      return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((e.clientY - rect.top) * 2) / rect.height,
      ),
      camera,
    );
    const target = ray
      .intersectObjects(targets, false)
      .find((h) => h.object.visible);
    if (target) {
      goal.copy(target.object.position);
      travel = true;
    } else travel = !!ray.ray.intersectPlane(floor, goal);
    goal.y = 0;
    goal.clampLength(0, 8);
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary) return;
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      aim(e);
    },
    options,
  );
  canvas.addEventListener("pointermove", aim, options);
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      pointer = -1;
    },
    options,
  );
  function resetInput() {
    keys.clear();
    travel = false;
    pointer = -1;
    hop = false;
  }
  window.addEventListener("blur", resetInput, options);
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        finished ||
        canvas.dataset.paused === "true" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      if (e.code === "Space") {
        if (
          e.target instanceof HTMLButtonElement &&
          !e.target.contains(canvas) &&
          e.target.matches(":focus-visible")
        )
          return;
        e.preventDefault();
        if (!e.repeat) hop = true;
        return;
      }
      if (
        ![
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "ArrowUp",
          "ArrowLeft",
          "ArrowDown",
          "ArrowRight",
        ].includes(e.code)
      )
        return;
      e.preventDefault();
      keys.add(e.code);
      travel = false;
    },
    options,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), options);
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  const ringGeo = new T.RingGeometry(0.98, 1, 96);
  function ring(radius: number, color: number) {
    const mesh = new T.Mesh(
      ringGeo,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(radius);
    mesh.position.y = 0.025;
    arena.add(mesh);
    return mesh;
  }
  const radius = 8.9;
  const edge = ring(radius, 0x7fffff);
  const halo = ring(radius + 0.21, 0x954aff);
  const border = new T.Mesh(
    new T.RingGeometry(radius - 0.6, radius + 0.9, 128),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time: { value: 0 }, danger: { value: 0 } },
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float time,danger;
      void main(){
        float d=length(p)-8.9;
        float a=atan(p.y,p.x);
        float dash=smoothstep(.2,.35,sin(a*64.));
        float pulse=.5+.5*cos(5.*a-3.*time);
        vec3 tint=mix(mix(vec3(.13,.88,1.),vec3(.53,.24,1.),pulse),vec3(1.,.24,.15),danger);
        float glow=exp(-abs(d)*5.)*(.46+pulse*.5)+dash*exp(-abs(d-.42)*28.);
        gl_FragColor=vec4(tint,glow);
      }`,
    }),
  );
  border.rotation.x = -Math.PI / 2;
  border.position.y = 0.036;
  arena.add(border);
  const fractures = new T.Group();
  const seams: number[] = [];
  for (let i = 0; i < 11; i++) {
    let x = 0,
      z = 0;
    for (let j = 1; j <= 6; j++) {
      const a = i * 2.4 + Math.sin(j * 17 + i) * 0.13;
      const r = j * (0.47 + 0.19 * Math.cos(i));
      const u = r * Math.cos(a),
        v = r * Math.sin(a);
      seams.push(x, 0, z, u, 0, v);
      if (j % 3 === 0)
        seams.push(
          u,
          0,
          v,
          u + 0.55 * Math.cos(a + 0.73),
          0,
          v + 0.55 * Math.sin(a + 0.73),
        );
      x = u;
      z = v;
    }
  }
  const cracks = new T.BufferGeometry();
  cracks.setAttribute("position", new T.Float32BufferAttribute(seams, 3));
  const fissures = Array.from({ length: limit }, () => {
    const lines = new T.LineSegments(
      cracks,
      new T.LineBasicMaterial({
        color: 0xbffaff,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    lines.visible = false;
    fractures.add(lines);
    return lines;
  });
  arena.add(fractures);
  const ripples = ring(1, 0xefadff);
  const reach = 4.8;
  const preview = ring(reach, 0xc8ff49);
  const shock = ring(1, 0xa6ffff),
    marker = ring(0.46, 0xc0ff29),
    shadow = ring(1.06, 0x59efff);
  const cube = new RoundedBoxGeometry(1.12, 1.12, 1.12, 3, 0.1);
  const trim = new T.EdgesGeometry(new T.BoxGeometry(1.069, 1.069, 1.069));
  const outline = new T.LineBasicMaterial({
    color: 0xfaffff,
    transparent: true,
    opacity: 0.77,
  });
  const white = new T.Color(0xffffff);
  const diamond = new T.OctahedronGeometry(0.34);
  // Light pools on the ice place the targets even while the blocks scatter.
  const poolGeo = new T.PlaneGeometry(6, 6);
  const palette = [0x16e3ff, 0xbaff25, 0xff68bf, 0xffae46, 0x988aff, 0xff6868];
  const towers = levels[level].towers.map(([x, z, rows, column], index) => {
    const color = palette[index];
    const pool = new T.Mesh(
      poolGeo,
      new T.ShaderMaterial({
        uniforms: { tint: { value: new T.Color(color) } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec2 v;uniform vec3 tint;void main(){float r=length(v-.5);gl_FragColor=vec4(tint,.4*(1.-smoothstep(.08,.5,r))+.24*exp(-120.*abs(r-.34)));}",
      }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.018, z);
    arena.add(pool);
    const base = ring(2.05, color);
    base.position.set(x, 0.03, z);
    const gem = new T.Mesh(diamond, new T.MeshBasicMaterial({ color }));
    arena.add(gem);
    const material = new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.41,
      metalness: 0.25,
      roughness: 0.21,
    });
    const blocks = [];
    for (let row = 0; row < rows; row++)
      for (let j = 0; j < (column ? 1 : rows - row); j++) {
        const block = world.createRigidBody(
          R.RigidBodyDesc.dynamic()
            .setTranslation(
              x + (column ? 0 : (j - (rows - 1 - row) * 0.5) * 1.14),
              0.56 + row * 1.124,
              z,
            )
            .setLinearDamping(0.16)
            .setAngularDamping(0.35),
        );
        world.createCollider(
          R.ColliderDesc.cuboid(0.56, 0.56, 0.56)
            .setRestitution(0.24)
            .setFriction(0.57),
          block,
        );
        const mesh = new T.Mesh(cube, material);
        mesh.add(new T.LineSegments(trim, outline));
        arena.add(mesh);
        blocks.push({ block, mesh, out: false });
      }
    return {
      blocks,
      gem,
      base,
      pool,
      x,
      z,
      rows,
      hit: false,
      fall: -1,
      crown: blocks[blocks.length - 1].block,
    };
  });
  const targets = towers.flatMap((tower) => tower.blocks.map((b) => b.mesh));
  // Share one batch of faceted ice between all simultaneous collapses.
  const shards = new T.InstancedMesh(diamond, new T.MeshBasicMaterial(), 96);
  shards.frustumCulled = false;
  shards.count = 0;
  arena.add(shards);
  const chip = new T.Object3D();
  const particles = Array.from({ length: 96 }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
    color: new T.Color(),
  }));
  let cursor = 0;
  function spray(x: number, z: number, tint: T.Color, y = 1.6) {
    for (let i = 0; i < 19; i++) {
      const p = particles[cursor++ % particles.length];
      p.p.set(x, y, z);
      p.color.copy(tint);
      p.v.set(Math.sin(i * 2.4) * 4, 3 + (i % 8), Math.cos(i * 2.4) * 4);
      p.life = 1.3;
    }
  }
  let ready = true,
    jumps = 0,
    landed = 0,
    combo = 0,
    finished = false,
    slow = 0;
  let remaining = targets.length,
    clock = levels[level].seconds,
    started = false,
    reason: Status["reason"];
  let dirty = false;
  function publish() {
    report({
      score,
      jumps,
      combo,
      remaining,
      seconds: Math.ceil(clock),
      started,
      reason,
      ready,
      impact: landed,
      phase: finished
        ? reason
          ? "lost"
          : "won"
        : landed === limit || remaining === 0
          ? "settling"
          : "playing",
    });
    dirty = false;
  }
  function finish(cause?: Status["reason"]) {
    // Only the cubes still in play are visible in the frozen result.
    if (cause) {
      outline.color.setHex(0xffefd4);
      outline.opacity = 1;
      for (const tower of towers) {
        const material = tower.blocks[0].mesh.material;
        material.color.setHex(0xff704a);
        material.emissive.setHex(0xff592c);
        material.emissiveIntensity = 0.8;
      }
    }
    reason = cause;
    win = elapsed;
    finished = true;
    ready = false;
    resetInput();
    dirty = true;
  }
  // Half-width of the rotated cube along the outward normal. The trailing
  // face must clear the boundary before it can be removed from Rapier.
  const normal = new T.Vector3(),
    inverse = new T.Quaternion();
  function outside(block: R.RigidBody) {
    const p = block.translation(),
      d = Math.hypot(p.x, p.z);
    if (d < radius + 0.56) return false;
    normal
      .set(p.x / d, 0, p.z / d)
      .applyQuaternion(inverse.copy(block.rotation()).invert());
    return (
      d -
        0.56 * (Math.abs(normal.x) + Math.abs(normal.y) + Math.abs(normal.z)) >=
      radius
    );
  }
  const fallDuration = 1.25;
  let elapsed = 0,
    carry = 0,
    score = 0,
    jump = -2,
    blast = -2,
    burst = -5,
    win = -2,
    angle = 0;
  const from = camera.position.clone(),
    fromBody = body.position.clone(),
    look = camera
      .getWorldDirection(new T.Vector3())
      .multiplyScalar(from.distanceTo(fromBody))
      .add(from);
  const follow = new T.Vector3(),
    previousX = camera.view?.offsetX ?? 0,
    previousY = camera.view?.offsetY ?? 0;
  function step(dt: number) {
    elapsed += dt;
    if (!finished && remaining > 0 && landed < limit) {
      direction
        .set(
          held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
          0,
          held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp"),
        )
        .normalize();
      if (travel) {
        direction.subVectors(goal, pos).clampLength(0, 1);
        if (direction.length() < 0.2) travel = false;
      }
      velocity.lerp(direction.multiplyScalar(9), 0.145);
      pos.addScaledVector(velocity, dt).clampLength(0, 8);
      if (velocity.length() > 0.35) {
        const turn = Math.atan2(velocity.x, velocity.z) - angle;
        angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.22;
      }
      if (!ready && jumps < limit && elapsed - jump > 0.86) {
        ready = true;
        publish();
      }
      if (hop && jumps < limit && ready) {
        ready = false;
        jump = elapsed;
        jumps++;
        publish();
      }
    } else velocity.setScalar(0);
    hop = false;
    const phase = Math.min(1, (elapsed - jump) / 0.64);
    pos.y = 0;
    const altitude = 8 * phase * (1 - phase);
    hero.setNextKinematicTranslation({ x: pos.x, y: 1 + altitude, z: pos.z });
    if (!finished && phase === 1 && blast < jump) {
      landed = jumps;
      combo = 0;
      publish();

      blast = elapsed;
      const crack = fissures[landed - 1];
      crack.position.set(pos.x, 0.065, pos.z);
      crack.rotation.y = landed * 2.4;
      shock.position.set(pos.x, 0.06, pos.z);
      for (const { blocks } of towers)
        for (const { block, out } of blocks) {
          if (out) continue;
          const p = block.translation(),
            dx = p.x - pos.x,
            dz = p.z - pos.z,
            d = Math.hypot(dx, dz);
          if (d > reach) continue;
          const power = 23 - 1.6 * d;
          const distance = Math.hypot(p.x, p.z) || 1;
          const a = (power * 0.78) / Math.max(0.15, d),
            b = (power * 0.22) / distance;
          block.applyImpulse(
            { x: dx * a + p.x * b, y: 6, z: dz * a + p.z * b },
            true,
          );
        }
    }
    if (!finished) world.step();
    if (!finished) {
      // Process all exits before the crystal verdict on the same physics tick.
      for (const tower of towers) {
        for (const piece of tower.blocks) {
          if (piece.out || !outside(piece.block)) continue;
          const point = piece.block.translation();
          spray(point.x, point.z, piece.mesh.material.color, point.y);
          piece.out = true;
          piece.mesh.visible = false;
          piece.block.setEnabled(false);
          remaining--;
          combo = elapsed - burst < 0.75 ? combo + 1 : 1;
          burst = elapsed;
          if (combo === 3) slow = 0.25;
          if (!remaining) slow = 0.5;
          dirty = true;
        }
        if (tower.hit) continue;
        const crown = tower.crown.translation();
        if (
          tower.fall < 0 &&
          (Math.hypot(crown.x - tower.x, crown.z - tower.z) > 0.9 ||
            crown.y < (tower.rows - 1) * 1.124 - 0.04)
        ) {
          tower.fall = elapsed;
        }
        if (tower.fall >= 0 && elapsed - tower.fall >= fallDuration) {
          tower.hit = true;
          score++;
          dirty = true;
          spray(tower.x, tower.z, tower.gem.material.color, 0.25);
        }
      }
      if (score === towers.length) finish(remaining ? "crystal" : undefined);
      else if (landed === limit && remaining && elapsed - blast > 2.8)
        finish("jumps");
    }
    for (const p of particles)
      if (p.life > 0) {
        p.life -= dt;
        p.v.y -= 14 * dt;
        p.p.addScaledVector(p.v, dt);
      }
  }
  publish();
  return {
    resetInput,
    frame(
      delta: number,
      reduced: boolean,
      requestJump: boolean,
      width: number,
      height: number,
    ) {
      if (requestJump && !finished) hop = true;
      if (!finished) {
        if (!started && (travel || hop || keys.size)) {
          started = true;
          dirty = true;
        }
        // The clock measures the time to clear the ice. Once the last cube
        // exits, only the crystal animation remains and input is locked.
        if (started && remaining > 0) {
          const before = Math.ceil(clock);
          clock = Math.max(0, clock - delta);
          if (before !== Math.ceil(clock)) dirty = true;
          if (clock <= 0) finish("time");
        }
      }
      slow = Math.max(0, slow - delta);
      carry += Math.min(0.1, delta) * (slow > 0 && !reduced ? 0.42 : 1);
      while (carry >= 1 / 60) {
        step(1 / 60);
        carry -= 1 / 60;
      }
      if (dirty) publish();
      const t = elapsed,
        enter = reduced ? 1 : T.MathUtils.smootherstep(t, 0, 1.35);
      const victory =
        finished && !reason && !reduced
          ? Math.sin(Math.PI * T.MathUtils.smoothstep(t - win, 0, 2.7))
          : 0;
      const phase = Math.min(1, (elapsed - jump) / 0.64);
      const altitude = 8 * phase * (1 - phase);
      const slam = Math.max(0, 1 - (t - blast) * 4);
      body.position.copy(pos);
      body.position.y = 1.38 + altitude - 0.23 * slam + 0.06 * Math.sin(t * 7);
      if (victory > 0) {
        body.position.y +=
          victory * (1 + Math.abs(Math.sin((t - win) * starsFor(jumps) * 2)));
      }
      body.position.lerp(fromBody, 1 - enter);
      body.rotation.set(
        0.024 * velocity.length(),
        angle + 2 * Math.PI * phase * (reduced ? 0 : 1) + victory * Math.PI * 2,
        -0.032 * velocity.x,
      );
      body.scale.set(1 + 0.19 * slam, 1 - 0.21 * slam, 1 + 0.19 * slam);
      arena.scale.y = Math.max(0.001, enter);
      for (const { blocks, gem, base, pool, x, z, hit, rows, fall } of towers) {
        for (const { mesh, block, out } of blocks) {
          if (out) continue;
          mesh.position.copy(block.translation());
          mesh.quaternion.copy(block.rotation());
        }
        const drop =
          fall < 0
            ? 0
            : Math.min(1, ((finished ? win : t) - fall) / fallDuration);
        gem.position.set(
          x,
          T.MathUtils.lerp(rows * 1.124 + 0.78, 0.26, drop * drop) +
            (reduced || drop ? 0 : 0.17 * Math.sin(t * 3)),
          z,
        );
        gem.rotation.y = reduced ? 0 : t * 2;
        gem.visible = pool.visible = !hit && !reason;
        const close = !hit && Math.hypot(x - pos.x, z - pos.z) <= reach;
        gem.scale.setScalar(
          close ? 1.42 + (reduced ? 0 : 0.12 * Math.sin(6 * t)) : 1,
        );
        gem.material.color.copy(base.material.color);
        if (close) gem.material.color.lerp(white, 0.64);
        base.material.opacity = reason ? 0 : hit ? 0.14 : close ? 1 : 0.55;
      }
      const danger = score === towers.length - 1;
      border.material.uniforms.time.value = reduced ? 0 : t;
      border.material.uniforms.danger.value = danger ? 1 : 0;
      for (let i = 0; i < landed; i++) {
        const crack = fissures[i],
          age = i === landed - 1 ? t - blast : 2;
        crack.visible = !reduced;
        crack.scale.setScalar(Math.min(1, age * 5));
        crack.material.opacity = 0.18 + 0.82 * Math.exp(-age * 3);
      }
      edge.material.color.setHex(danger ? 0xff866d : 0x7bfaff);
      halo.material.opacity = reduced ? 0.5 : 0.5 + 0.35 * Math.sin(t * 4);
      ripples.visible = !reduced && t - blast < 0.78;
      ripples.position.copy(shock.position);
      ripples.scale.setScalar(0.25 + 6 * (t - blast));
      ripples.material.opacity = Math.max(0, 1 - (t - blast) / 0.78);
      if (reason && !reduced) body.rotation.z = 0.24;
      if (!finished && score === towers.length - 1 && !reduced)
        body.rotation.z += 0.055 * Math.sin(t * 14);
      let count = 0;
      if (!reduced)
        for (const p of particles) {
          if (p.life <= 0 || p.p.y < 0) continue;
          chip.position.copy(p.p);
          chip.rotation.set(t * 6 + p.v.x, t * 4, p.v.z);
          chip.scale
            .set(0.19, 0.48, 0.16)
            .multiplyScalar(Math.min(1, p.life * 3));
          chip.updateMatrix();
          shards.setMatrixAt(count, chip.matrix);
          shards.setColorAt(count++, p.color);
        }
      shards.count = count;
      if (count) {
        shards.instanceMatrix.needsUpdate = true;
        if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
      }
      preview.visible = !finished && remaining > 0 && landed < limit;
      preview.position.set(pos.x, 0.045, pos.z);
      preview.material.opacity = phase < 1 ? 0.95 : 0.64;
      marker.visible = travel;
      marker.position.set(goal.x, 0.05, goal.z);
      shadow.position.set(pos.x, 0.05, pos.z);
      shock.visible = t - blast < 0.55;
      shock.scale.setScalar(0.3 + 9 * (t - blast));
      shock.material.opacity = Math.max(0, 1 - (t - blast) / 0.55);
      const aspect = width / height;
      // Fit the frozen board between the loss summary and the retry controls.
      const review = !reason
        ? 0
        : reduced
          ? 1
          : T.MathUtils.smoothstep(t - win, 0, 0.38);
      const sideLayout = height <= 500 && aspect > 1;
      const normalDistance = Math.max(21.6, 22.6 / aspect);
      const reviewDistance = sideLayout
        ? Math.max(23, 43 / aspect)
        : height < 700
          ? 37
          : 30;
      const distance = T.MathUtils.lerp(
        normalDistance,
        Math.max(normalDistance, reviewDistance),
        review,
      );
      follow.lerp(pos, 0.085);
      const target = new T.Vector3(
        follow.x * Math.min(0.42, aspect * 0.22),
        1.1,
        follow.z * 0.34,
      );
      target.x *= 1 - review;
      target.z *= 1 - review;
      const arc = 0.38 * Math.sin(Math.PI * enter) + victory * 0.52;
      const pitch = 0.62 + 0.16 * enter - 0.27 * victory;
      const radius = distance * (1 - 0.22 * victory);
      camera.position
        .set(
          Math.sin(arc) * Math.cos(pitch) * radius,
          Math.sin(pitch) * radius,
          Math.cos(arc) * Math.cos(pitch) * radius,
        )
        .add(target)
        .lerp(from, 1 - enter);
      camera.lookAt(target.lerp(look, 1 - enter));
      camera.fov =
        40 +
        enter * (10 + (!reduced ? velocity.length() * 0.39 + slam * 4 : 0));
      camera.setViewOffset(
        width,
        height,
        previousX * (1 - enter),
        previousY * (1 - enter) + (sideLayout ? 0 : 0.075 * height * review),
        width,
        height,
      );
    },
    dispose() {
      listeners.abort();
      surface.remove(arena);
      world.free();
      shards.dispose();
      arena.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Line) {
          obj.material.dispose();
          obj.geometry.dispose();
        }
      });
    },
  };
}
