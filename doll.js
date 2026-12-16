// Parametric cotton doll. Requires THREE as a browser global.
window.Cotton = (() => {
  const palettes = {
    ink: ["#312932", "#fff3dc", "#282534", "#ad3248"],
    snow: ["#65504a", "#fffaf1", "#8faaba", "#dceaf1"],
    tea: ["#653e32", "#edd6b7", "#873743", "#f2d9b3"],
  };
  const tool = {
    name: "send_cotton_doll",
    description:
      "根据对方亲口说过的偏好选配色、帽子和刺绣，写一句具体的选择理由。不要编造经历或放入敏感信息。",
    parameters: {
      type: "object",
      properties: {
        palette: { type: "string", enum: Object.keys(palettes) },
        hood: { type: "string", enum: ["cat", "bunny", "bear"] },
        charm: { type: "string", enum: ["moon", "star", "heart"] },
        note: { type: "string", maxLength: 100 },
      },
      required: ["palette", "hood", "charm", "note"],
    },
  };
  const shades = {
    墨黑: "#211f26",
    栗棕: "#643e31",
    奶茶: "#ba9273",
    银白: "#e5e1dc",
    亚麻金: "#eac789",
    雾蓝: "#738ba3",
    樱桃红: "#992e41",
    蜜桃粉: "#e2a198",
    黑茶: "#443535",
    松青: "#436664",
  };
  const choices = {
    color: Object.keys(shades),
    style: [
      "披肩发",
      "双马尾",
      "双丸子",
      "麻花辫",
      "短波波",
      "大波浪",
      "高丸子",
      "低双辫",
    ],
    mood: ["撒娇", "傲娇", "哭哭", "开心", "亲亲", "生气", "眨眼", "困困"],
    outfit: ["蕾丝裙", "水手服", "背带裤", "围裙洋装", "斗篷", "芭蕾裙"],
  };
  for (const [k, list] of Object.entries(choices))
    tool.parameters.properties[k] = { type: "string", enum: list };
  tool.parameters.properties.hood.enum.push("none");
  tool.description +=
    " 分别选择发色color、发型style、表情mood和服装outfit，高丸子使用无帽搭配。";
  function fitRecipe(recipe) {
    return recipe.style === "高丸子" && recipe.hood !== "none"
      ? { ...recipe, hood: "none" }
      : recipe;
  }
  function view(canvas, recipe) {
    recipe = fitRecipe(recipe);
    const T = THREE,
      scene = new T.Scene(),
      cam = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 20),
      renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
    renderer.setSize(720, 720, false);
    cam.position.set(0, 0.08, 8);
    cam.lookAt(0, 0, 0);
    const [base, cream, dress, ribbon] =
      palettes[recipe.palette] || palettes.ink;
    const root = new T.Group();
    scene.add(root);
    const { style, mood = "撒娇", outfit = "蕾丝裙" } = recipe,
      hair = shades[recipe.color] || base,
      bare = recipe.hood === "none";
    const cloth = document.createElement("canvas");
    cloth.width = cloth.height = 256;
    const ctx = cloth.getContext("2d");
    let seed = 4587;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 48000; i++) {
      ctx.fillStyle = "rgba(69,42,26," + rand() * 0.133 + ")";
      ctx.fillRect(rand() * 256, rand() * 256, 1, 1 + rand() * 3);
    }
    const map = new T.CanvasTexture(cloth);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(3, 2);
    const mats = new Map(),
      sphere = new T.SphereGeometry(1, 48, 32);
    function add(geo, c, x, y, z) {
      if (!mats.has(c))
        mats.set(
          c,
          new T.MeshStandardMaterial({
            color: c,
            map,
            bumpMap: map,
            bumpScale: 0.018,
            roughness: 1,
          }),
        );
      const o = new T.Mesh(geo, mats.get(c));
      o.position.set(x, y, z);
      root.add(o);
      return o;
    }
    function ball(c, x, y, z, a, b, d, r = 0) {
      const o = add(sphere, c, x, y, z);
      o.scale.set(a, b, d);
      o.rotation.z = r;
      return o;
    }
    function line(c, w, ...pts) {
      add(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
          22,
          w,
          7,
          false,
        ),
        c,
        0,
        0,
        0,
      );
    }
    const black = "#2b2129",
      skin = "#ffdbc2",
      pink = "#efaba7",
      white = "#fffdf6";
    const looseHair = ["披肩发", "大波浪", "短波波"].includes(style);
    const openHood = !bare && looseHair;
    // Keep the face opening unchanged; the nape has a real hem for loose hair.
    const hoodFloor = (rear) => -0.56 + 0.29 * T.MathUtils.smoothstep(rear, -0.48, 0.22);
    if (openHood) {
      const hood = new T.SphereGeometry(1, 64, 38);
      const pos = hood.attributes.position;
      const point = (a, t) => {
        const f = hoodFloor(Math.sin(a));
        const theta = Math.acos((f - 0.55) / 1.11) * t;
        return [-Math.cos(a) * Math.sin(theta), Math.cos(theta), -Math.sin(a) * Math.sin(theta)];
      };
      for (let j = 0; j <= 38; j++)
        for (let i = 0; i <= 64; i++)
          pos.setXYZ(j * 65 + i, ...point(i * Math.PI / 32, j / 38));
      // SphereGeometry's last ring was a pole; this opening needs its second triangle back.
      const faces = [];
      for (let j = 0; j < 38; j++)
        for (let i = 0; i < 64; i++) {
          const a = j * 65 + i + 1, b = a - 1, c = b + 65, d = a + 65;
          if (j) faces.push(a, b, d);
          faces.push(b, c, d);
        }
      // Azimuth is reversed to orient the opening. Invert winding to keep the outside visible.
      for (let i = 0; i < faces.length; i += 3) [faces[i + 1], faces[i + 2]] = [faces[i + 2], faces[i + 1]];
      hood.setIndex(faces);
      hood.computeVertexNormals();
      const shell = add(hood, cream, 0, 0.55, -0.12);
      shell.scale.set(1.27, 1.11, 1);
      const binding = [];
      for (let i = 0; i <= 48; i++) {
        const [x, y, z] = point(-0.38 + i * (Math.PI + 0.76) / 48, 1);
        binding.push([1.27 * x, 0.55 + 1.11 * y, -0.12 + z]);
      }
      line(cream, 0.022, ...binding);
    } else {
      ball(bare ? hair : cream, 0, 0.55, -0.12, 1.27, 1.11, 1);
    }
    ball(hair, 0, 0.49, 0.23, 1.13, 0.98, 0.87);
    ball(skin, 0, 0.36, 0.49, 1.02, 0.83, 0.78);
    const fuzz = [],
      colors = [];
    function fluff(x, y, z, a, b, d, n, c, opening = false) {
      const col = new T.Color(c);
      for (let i = 0; i < n; i++) {
        let v = new T.Vector3().randomDirection(),
          k = 1 + Math.random() * 0.027;
        if (opening && y + b * v.y < hoodFloor(-v.z / (Math.hypot(v.x, v.z) || 1))) continue;
        fuzz.push(
          x + a * v.x,
          y + b * v.y,
          z + d * v.z,
          x + a * v.x * k,
          y + b * v.y * k,
          z + d * v.z * k,
        );
        for (let j = 0; j < 2; j++) colors.push(col.r, col.g, col.b);
      }
    }
    fluff(0, 0.55, -0.12, 1.27, 1.11, 1, 32000, bare ? hair : cream, openHood);
    // A swept lock with a tapered tip and stitched grooves following its curve.
    function lock(points, width, depth = 0.72, c = hair) {
      const curve = new T.CatmullRomCurve3(
          points.map((p) => new T.Vector3(...p)),
        ),
        v = [],
        uv = [],
        idx = [];
      const n = 32,
        m = 32;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          p = curve.getPoint(t),
          dir = curve.getTangent(t),
          side = new T.Vector3(-dir.y, dir.x, 0).normalize(),
          front = new T.Vector3().crossVectors(dir, side);
        const rad = width * Math.sin(Math.PI * t) ** 0.46 * (1.27 - 0.55 * t);
        for (let j = 0; j <= m; j++) {
          const a = (2 * Math.PI * j) / m,
            r = rad * (1 + 0.035 * Math.cos(10 * a + t * 2));
          const pt = p
            .clone()
            .addScaledVector(side, r * Math.cos(a))
            .addScaledVector(front, r * depth * Math.sin(a));
          if (c === hair && j < m && i > 0 && i < n) {
            for (let f = 0; f < 2; f++) {
              const q = pt.clone().lerp(p, rand() * 0.065),
                out = q.clone().sub(p).normalize();
              const end = q
                .clone()
                .addScaledVector(dir, 0.014 + rand() * 0.031)
                .addScaledVector(out, 0.004 + rand() * 0.012);
              fuzz.push(...q.toArray(), ...end.toArray());
              const col = new T.Color(c).lerp(
                new T.Color(0xffeddb),
                rand() * 0.069,
              );
              colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
            }
          }
          v.push(...pt.toArray());
          uv.push(j / m, t);
          const k = i * (m + 1) + j;
          if (i * j) idx.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      add(geo, c, 0, 0, 0);
    }
    // Gathered fabric panels, with scallops and a continuous bound edge.
    function gather(c, y, h, top, bottom, folds, depth = 0.78) {
      const n = folds * 14,
        points = [],
        uv = [],
        faces = [],
        rim = [];
      for (let j = 0; j <= 9; j++)
        for (let i = 0; i <= n; i++) {
          const a = (i * 2 * Math.PI) / n,
            t = j / 9,
            f = Math.sin(folds * a),
            r =
              top +
              (bottom - top) * Math.pow(t, 0.8) +
              t * (0.026 * f + 0.007 * Math.cos(folds * a * 2));
          const p = [
            Math.sin(a) * r,
            y -
              h * t +
              t *
                t *
                (0.015 * Math.cos(a * folds) + 0.006 * Math.cos(2 * a * folds)),
            Math.cos(a) * r * depth,
          ];
          points.push(...p);
          uv.push(i / n, t);
          if (j === 9 && i < n) rim.push(new T.Vector3(...p));
          const k = j * (n + 1) + i;
          if (j * i) faces.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
        }
      const mesh = new T.BufferGeometry();
      mesh.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      mesh.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      mesh.setIndex(faces);
      mesh.computeVertexNormals();
      const o = add(mesh, c, 0, 0, 0);
      o.material = o.material.clone();
      o.material.side = T.DoubleSide;
      add(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(rim, true),
          n * 2,
          0.011,
          5,
          true,
        ),
        cream,
        0,
        0,
        0,
      );
    }
    function satin(x, y, z, size, sign = 1) {
      for (const s of [-1, 1]) {
        const v = [],
          idx = [],
          uv = [];
        for (let j = 0; j < 33; j++)
          for (let k = 0; k <= 6; k++) {
            const a = (j * Math.PI) / 16,
              t = (1 - Math.cos(a)) * 0.5,
              w = k / 3 - 1;
            v.push(
              x + s * size * (0.013 + 0.292 * t + 0.026 * w * t),
              y + size * (0.081 * t + w * (0.035 + 0.082 * t)),
              z +
                sign *
                  size *
                  (0.079 * Math.sin(a) + 0.024 * Math.cos(4 * w) * (0.5 + t)),
            );
            uv.push(j / 32, k / 6);
            const i = j * 7 + k;
            if (j * k) idx.push(i - 8, i - 1, i, i - 8, i, i - 7);
          }
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
        geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        const mesh = add(geo, ribbon, 0, 0, 0);
        mesh.material = mesh.material.clone();
        mesh.material.side = T.DoubleSide;
        mesh.material.roughness = 0.49;
        lock(
          [
            [x, y, z],
            [x + s * 0.085 * size, y - 0.097 * size, z],
            [x + s * 0.151 * size, y - 0.26 * size, z + sign * 0.058],
          ],
          0.065 * size,
          0.32,
          ribbon,
        );
      }
      ball(
        "#c89a60",
        x,
        y,
        z + 0.048 * sign,
        size * 0.071,
        size * 0.071,
        0.044,
      );
      ball("#fffae7", x, y, z + 0.08 * sign, size * 0.053, size * 0.053, 0.041);
    }
    // Running stitch along the two panels of the bonnet.
    const thread = [],
      stitchTone = new T.Color(bare ? hair : cream).multiplyScalar(0.63);
    for (let j = 0; j < 82; j++) {
      const a = -1.35 + j * 0.034;
      for (const d of [0, 0.019])
        thread.push(
          0,
          0.55 + 1.118 * Math.sin(a + d),
          -0.12 - 1.008 * Math.cos(a + d),
        );
    }
    const seamGeo = new T.BufferGeometry();
    seamGeo.setAttribute("position", new T.Float32BufferAttribute(thread, 3));
    root.add(
      new T.LineSegments(
        seamGeo,
        new T.LineBasicMaterial({ color: stitchTone }),
      ),
    );
    const iris = document.createElement("canvas");
    iris.width = iris.height = 384;
    const pen = iris.getContext("2d");
    pen.translate(192, 192);
    function dot(x, y, r, c) {
      pen.fillStyle = c;
      pen.beginPath();
      pen.arc(x, y, r, 0, Math.PI * 2);
      pen.fill();
    }
    dot(0, 0, 191, "#301e26");
    const grad = pen.createLinearGradient(0, -160, 0, 164);
    grad.addColorStop(0, "#211521");
    grad.addColorStop(0.54, "#55343a");
    grad.addColorStop(1, recipe.palette === "snow" ? "#92c7ce" : "#e3a274");
    dot(0, 5, 165, grad);
    for (let i = 0; i < 148; i++) {
      let a = i * 0.0425;
      pen.strokeStyle = i % 2 ? "#fff4cd44" : "#17081838";
      pen.lineWidth = 2;
      pen.beginPath();
      pen.moveTo(88 * Math.sin(a), 88 * Math.cos(a));
      pen.lineTo(160 * Math.sin(a), 160 * Math.cos(a));
      pen.stroke();
    }
    dot(0, -34, 112, "#281c26");
    dot(-61, -81, 41, "#fffdf7");
    dot(-113, -18, 13, "#ffede0");
    dot(94, -48, 12, "#ffe2ba");
    pen.fillStyle = "#fff6de";
    pen.beginPath();
    for (let i = 0; i < 8; i++) {
      let a = (i * Math.PI) / 4,
        r = i % 2 ? 9 : 38;
      pen.lineTo(66 + r * Math.sin(a), 90 + r * Math.cos(a));
    }
    pen.fill();
    for (let i = -380; i < 384; i += 5) {
      pen.strokeStyle = "#fff2dd19";
      pen.lineWidth = 1.4;
      pen.beginPath();
      pen.moveTo(i, -192);
      pen.lineTo(i + 135, 192);
      pen.stroke();
    }
    const eyeMap = new T.CanvasTexture(iris);
    eyeMap.colorSpace = T.SRGBColorSpace;
    function eye(s) {
      const geo = new T.PlaneGeometry(0.405, 0.497, 22, 22),
        verts = geo.attributes.position;
      for (let i = 0; i < verts.count; i++) {
        const x = verts.getX(i) + s * 0.438,
          y = verts.getY(i) + 0.388;
        verts.setXYZ(
          i,
          x,
          y,
          0.509 +
            0.78 * Math.sqrt(1 - (x / 1.02) ** 2 - ((y - 0.36) / 0.83) ** 2),
        );
      }
      root.add(
        new T.Mesh(
          geo,
          new T.MeshBasicMaterial({
            map: eyeMap,
            transparent: true,
            alphaTest: 0.4,
          }),
        ),
      );
    }
    for (const s of [-1, 1]) {
      const bunny = recipe.hood === "bunny",
        cat = recipe.hood === "cat";
      if (!bare && cat) {
        const ear = add(
          new T.ConeGeometry(0.4, 0.72, 48),
          cream,
          0.89,
          1.37,
          -0.09,
        );
        ear.rotation.z = -s * 0.43;
        ear.position.x *= s;
        ball(pink, s * 0.94, 1.45, 0.095, 0.15, 0.25, 0.085, -s * 0.43);
      } else if (!bare) {
        ball(
          cream,
          s * 0.81,
          1.38,
          -0.1,
          0.34,
          bunny ? 0.58 : 0.36,
          0.28,
          -s * 0.45,
        );
        ball(
          pink,
          s * 0.84,
          1.43,
          0.14,
          0.19,
          bunny ? 0.36 : 0.19,
          0.08,
          -s * 0.45,
        );
      }

      if (style === "披肩发" || style === "大波浪" || style === "短波波") {
        const bob = style === "短波波",
          wave = style === "大波浪";
        for (let j = 0; j < 6; j++) {
          const a = (j + 0.2) * 0.28;
          const strand = ball(hair, s * 1.05 * Math.cos(a), bob ? 0.24 : -0.03,
            -0.83 * Math.sin(a), 0.28, bob ? 0.72 : 1.02, 0.32, s * 0.04);
          if (openHood) {
            strand.updateMatrix();
            const fitted = strand.geometry.clone().applyMatrix4(strand.matrix);
            const pos = fitted.attributes.position;
            for (let k = 0; k < pos.count; k++) {
              const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k) + 0.12;
              const q = Math.hypot(x / 1.27, z);
              const rear = -z / (q || 1);
              const floor = hoodFloor(rear);
              const hoodRadius = Math.sqrt(Math.max(0.002, 1 - ((Math.max(y, floor) - 0.55) / 1.11) ** 2));
              const tuck = T.MathUtils.smoothstep(rear, -0.58, -0.18) * T.MathUtils.smoothstep(y, floor - 0.44, floor - 0.035);
              const hairExit = Math.min(0.18, Math.max(0, floor - y) * 0.42);
              const kFold = T.MathUtils.lerp(1, Math.min(1, (0.985 * hoodRadius + hairExit) / (q || 1)), tuck);
              pos.setXYZ(k, x * kFold, y, z * kFold - 0.12);
            }
            fitted.computeVertexNormals();
            strand.geometry = fitted;
            strand.position.set(0, 0, 0);
            strand.rotation.set(0, 0, 0);
            strand.scale.set(1, 1, 1);
          }
        }
        if (openHood && !wave)
          lock([
            [s * 0.98, 0.65, 0.617],
            [s * 1.092, 0.25, 0.533],
            [s * 1.175, -0.15, 0.402],
            [s * 1.185, bob ? -0.41 : -0.69, 0.26],
            [s * 1.06, bob ? -0.56 : -1.04, 0.205],
          ], bob ? 0.16 : 0.20, 0.70);
        if (wave)
          for (let i = 0; i < 3; i++)
            lock(
              [
                [s * (0.86 + i * 0.13), 0.77, 0.12],
                [s * (0.98 + i * 0.14), 0.04, 0.37],
                [s * (0.91 + i * 0.15), -0.36, 0.43],
                [s * (1.07 + i * 0.14), -0.73, 0.34],
                [s * (0.87 + i * 0.16), -1.06, 0.35],
              ],
              0.175,
            );
      }
      if (style === "双马尾") {
        for (let i = -1; i < 2; i++)
          lock(
            [
              [s * 1.07, 0.69, -0.07],
              [s * (1.4 + i * 0.18), 0.2, -0.01],
              [s * (1.5 + i * 0.19), -0.43, 0.015],
              [s * (1.34 + i * 0.17), -0.89, 0.18],
              [s * (1.15 + i * 0.11), -0.72, 0.22],
            ],
            0.224,
            1.15,
          );

        satin(s * 1.24, 0.566, 0.349, 0.87);
      }
      if (style === "双丸子" || (style === "高丸子" && s === 1)) {
        const x = style === "高丸子" ? 0 : s * 1.19,
          y = x ? 1.02 : 1.57;
        ball(hair, x, y, -0.15, 0.437, 0.396, 0.427);
        for (let i = -1; i <= 1; i++)
          ball(hair, x + i * 0.16, y, 0.056, 0.218, 0.34, 0.218, 0.55);
        satin(x, y - 0.235, 0.368, 0.787);
      }
      if (style === "麻花辫" || style === "低双辫") {
        const braid = style === "麻花辫";
        if (braid) {
          for (let j = 0; j < 3; j++) {
            const path = [];
            for (let i = 0; i <= 72; i++) {
              const t = i / 72,
                a = 2 * Math.PI * (t * 2.28 + j / 3),
                taper = 0.99 - 0.35 * t;
              path.push(
                new T.Vector3(
                  s *
                    (1.025 +
                      0.065 * Math.sin(t * Math.PI) +
                      0.115 * Math.sin(a) * taper),
                  0.186 - 1.052 * t,
                  0.403 - 0.066 * Math.sin(2 * a) * taper,
                ),
              );
            }
            add(
              new T.TubeGeometry(
                new T.CatmullRomCurve3(path),
                118,
                0.082,
                12,
                false,
              ),
              hair,
              0,
              0,
              0,
            );
          }
        } else ball(hair, s * 1.02, -0.445, 0.14, 0.25, 0.56, 0.25, -s * 0.23);
        ball(hair, s * 1.06, -1, 0.44, 0.116, 0.186, 0.117, s * 0.28);
        satin(s * 1.06, -0.855, 0.562, 0.675);
      }

      lock(
        [
          [s * 0.72, 1.08, 0.66],
          [s * 0.889, 0.68, 0.817],
          [s * 0.91, 0.204, 0.89],
          [s * 0.795, -0.19, 0.82],
        ],
        0.158,
      );
      const blush = ball(
        "#ffac9d",
        s * 0.636,
        0.159,
        1.073,
        0.176,
        0.084,
        0.027,
      );
      blush.rotation.y = s * 0.556;
      blush.rotation.x = 0.21;
      for (let i = -1; i <= 1; i++)
        line(
          "#ce7674",
          0.009,
          [s * 0.64 + i * 0.052, 0.13, 1.122 - s * i * 0.036],
          [s * 0.66 + i * 0.052, 0.195, 1.111 - s * i * 0.036],
        );
      const shut =
        ["开心", "困困", "亲亲"].includes(mood) || (mood === "眨眼" && s === 1);
      if (shut) {
        const up = mood === "开心";
        line(
          black,
          0.029,
          [s * 0.246, 0.385, 1.25],
          [s * 0.435, up ? 0.506 : 0.302, 1.21],
          [s * 0.64, 0.402, 1.12],
        );
        line(
          black,
          0.019,
          [s * 0.568, up ? 0.46 : 0.345, 1.165],
          [s * 0.665, up ? 0.52 : 0.29, 1.104],
        );
      } else {
        eye(s);
        lock(
          [
            [s * 0.226, 0.456, 1.265],
            [s * 0.38, 0.61, 1.19],
            [s * 0.559, 0.562, 1.131],
            [s * 0.714, 0.64, 1.04],
          ],
          0.034,
          0.7,
          black,
        );
        lock(
          [
            [s * 0.539, 0.556, 1.141],
            [s * 0.618, 0.616, 1.103],
            [s * 0.644, 0.695, 1.067],
          ],
          0.021,
          0.7,
          black,
        );

        if (mood === "哭哭") {
          ball("#a4d5ef", s * 0.49, 0.185, 1.204, 0.117, 0.046, 0.035);
          ball("#96cceb", s * 0.545, 0.086, 1.18, 0.051, 0.109, 0.035);
          ball(white, s * 0.55, 0.069, 1.215, 0.018, 0.024, 0.01);
        }
        if (["傲娇", "生气", "哭哭"].includes(mood)) {
          let k =
            mood === "哭哭"
              ? -0.085
              : mood === "傲娇" && s === 1
                ? -0.04
                : 0.08;
          line(
            black,
            0.029,
            [s * 0.226, 0.71 - k, 1.208],
            [s * 0.404, 0.71, 1.194],
            [s * 0.557, 0.71 + k, 1.126],
          );
        }
      }
      if (s === 1) {
        const lip = "#8d4642";
        if (mood === "亲亲")
          line(
            lip,
            0.023,
            [-0.055, 0.219, 1.28],
            [0.063, 0.196, 1.28],
            [0, 0.142, 1.28],
            [0.063, 0.099, 1.28],
            [-0.055, 0.059, 1.28],
          );
        else if (mood === "开心" || mood === "眨眼") {
          ball(lip, 0, 0.157, 1.26, 0.142, 0.105, 0.026);
          ball(pink, 0, 0.112, 1.285, 0.092, 0.047, 0.014);
        } else if (mood === "哭哭" || mood === "生气")
          line(
            lip,
            0.021,
            [-0.135, 0.083, 1.247],
            [0, 0.163, 1.276],
            [0.135, 0.083, 1.247],
          );
        else if (mood === "傲娇")
          line(
            lip,
            0.018,
            [-0.115, 0.144, 1.264],
            [0.074, 0.119, 1.264],
            [0.153, 0.177, 1.247],
          );
        else if (mood === "困困")
          ball(lip, 0, 0.146, 1.27, 0.051, 0.062, 0.012);
      }
      if (mood === "撒娇")
        line(
          "#8d4642",
          0.014,
          [0, 0.172, 1.26],
          [s * 0.073, 0.13, 1.252],
          [s * 0.14, 0.18, 1.25],
        );
      ball(cream, s * 0.284, -1.316, 0.142, 0.228, 0.387, 0.252);
      ball(dress, s * 0.29, -1.55, 0.202, 0.268, 0.222, 0.345);
      ball(cream, s * 0.29, -1.506, 0.512, 0.17, 0.054, 0.043);
      for (const t of [-1, 1])
        ball(
          ribbon,
          s * 0.29 + t * 0.061,
          -1.541,
          0.567,
          0.074,
          0.046,
          0.028,
          t * 0.36,
        );
      ball("#f4d7a4", s * 0.29, -1.538, 0.603, 0.034, 0.034, 0.022);
      for (let i = -3; i <= 3; i++)
        ball(
          cream,
          s * 0.29 + i * 0.049,
          -1.655,
          0.217 + 0.346 * (0.88 - (i * 0.18) ** 2 * 0.6),
          0.012,
          0.007,
          0.01,
        );
      ball(skin, s * 0.71, -0.84, 0.22, 0.186, 0.224, 0.2, s * 0.52);
      ball(dress, s * 0.596, -0.61, 0.07, 0.234, 0.331, 0.244, s * 0.53);
      ball(cream, s * 0.677, -0.752, 0.159, 0.222, 0.082, 0.232, s * 0.53);
      for (let j = -3; j <= 3; j++)
        ball(
          cream,
          s * (0.68 + j * 0.049),
          -0.81 + j * 0.026,
          0.169 + 0.217 * Math.cos(j * 0.27),
          0.035,
          0.035,
          0.032,
        );
    }
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.242;
      lock(
        [
          [a * 0.46, 1.427, 0.44],
          [a * 0.82, 1.238, 0.821 - a * a * 0.21],
          [a - 0.03, 1.0 - 0.17 * a * a, 1.011 - a * a * 0.31],
          [
            a + (i < 0 ? -0.06 : 0.073),
            0.809 - 0.131 * a * a + 0.056 * Math.sin(i * 3.9 + 0.3),
            1.131 - a * a * 0.322,
          ],
        ],
        0.184,
        0.72,
      );
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        let a = (i * Math.PI) / 3;
        ball(
          cream,
          s * (0.89 + 0.061 * Math.cos(a)),
          0.786 + 0.061 * Math.sin(a),
          0.957,
          0.038,
          0.038,
          0.029,
        );
      }
      ball("#d2a367", s * 0.89, 0.786, 0.987, 0.031, 0.031, 0.024);
      for (let i = 0; i < 3; i++)
        ball(
          cream,
          s * (0.776 - i * 0.062),
          0.83 + i * 0.026,
          1.006 + i * 0.028,
          0.024,
          0.024,
          0.021,
        );
    }
    const fabric = new T.BufferGeometry();
    fabric.setAttribute("position", new T.Float32BufferAttribute(fuzz, 3));
    fabric.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    root.add(
      new T.LineSegments(
        fabric,
        new T.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.44,
        }),
      ),
    );
    const garmentStart = root.children.length;
    if (outfit === "背带裤") {
      ball(cream, 0, -0.68, 0, 0.56, 0.49, 0.416);
      ball(dress, 0, -0.88, 0.128, 0.484, 0.361, 0.39);
      for (const s of [-1, 1]) {
        ball(dress, s * 0.284, -1.127, 0.098, 0.306, 0.266, 0.343);
        ball(dress, s * 0.278, -0.57, 0.432, 0.069, 0.291, 0.047, s * 0.24);
        ball("#eec580", s * 0.25, -0.713, 0.51, 0.049, 0.049, 0.034);
      }
    } else {
      const tiered = ["蕾丝裙", "芭蕾裙"].includes(outfit);
      const skirt = new T.CylinderGeometry(
          0.404,
          tiered ? 0.61 : 0.79,
          0.94,
          128,
          10,
        ),
        pos = skirt.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let k =
          1 +
          0.065 *
            Math.cos(Math.atan2(pos.getX(i), pos.getZ(i)) * 14) *
            (0.5 - pos.getY(i));
        pos.setX(i, pos.getX(i) * k);
        pos.setZ(i, pos.getZ(i) * k * 0.78);
      }
      skirt.computeVertexNormals();
      add(skirt, dress, 0, -0.746, 0);
      // Trace piping and running stitches on the pleated surface.
      const hem = (a, h) => {
        const r =
          (0.79 - (0.386 * h) / 0.94) *
            (1 + 0.065 * Math.cos(14 * a) * (0.97 - h)) +
          0.011;
        return [r * Math.sin(a), -1.216 + h, 0.78 * r * Math.cos(a)];
      };
      if (!tiered && outfit !== "水手服") {
        const path = new T.CatmullRomCurve3(
          Array.from(
            { length: 224 },
            (_, j) => new T.Vector3(...hem((j * Math.PI) / 112, 0.047)),
          ),
          true,
        );
        add(new T.TubeGeometry(path, 280, 0.014, 6, true), cream, 0, 0, 0);
        const seam = [];
        for (let j = 0; j < 112; j++) {
          const a = (j * Math.PI) / 56;
          seam.push(...hem(a, 0.102), ...hem(a + 0.027, 0.102));
        }
        const stitches = new T.BufferGeometry();
        stitches.setAttribute(
          "position",
          new T.Float32BufferAttribute(seam, 3),
        );
        root.add(
          new T.LineSegments(
            stitches,
            new T.LineBasicMaterial({ color: cream }),
          ),
        );
      }
      if (outfit === "水手服") {
        for (let j = 0; j < 2; j++)
          for (const s of [-1, 1]) {
            const path = [];
            for (let i = 0; i <= 20; i++) {
              let a = (i * Math.PI) / 20 + j * 0,
                rad = 0.803 - j * 0.041;
              path.push([
                s * rad * Math.sin(a),
                -1.162 + j * 0.088,
                rad * 0.78 * Math.cos(a),
              ]);
            }
            line(cream, 0.018, ...path);
            line(
              cream,
              0.072,
              [s * 0.475, -0.359, 0.31],
              [s * 0.24, -0.554, 0.447],
              [0, -0.709, 0.5],
            );
          }
      } else if (outfit === "斗篷") {
        const cape = new T.CylinderGeometry(0.4, 0.87, 0.558, 96, 14, true);
        const pos = cape.attributes.position, rim = [];
        const opening = (a) => 0.41 * Math.abs(Math.sin(a)) ** 12;
        for (let i = 0; i < pos.count; i++) {
          const a = Math.atan2(pos.getX(i), pos.getZ(i));
          const t = (0.279 - pos.getY(i)) / 0.558;
          const r = 0.4 + 0.47 * t - t * opening(a) * 0.65;
          pos.setXYZ(i, r * Math.sin(a), pos.getY(i) + t * opening(a), 0.705 * r * Math.cos(a));
        }
        cape.computeVertexNormals();
        const capeMesh = add(cape, cream, 0, -0.56, 0);
        capeMesh.material = capeMesh.material.clone();
        capeMesh.material.side = T.DoubleSide;
        for (let i = 0; i <= 96; i++) {
          const a = i * Math.PI / 48, r = 0.87 - 0.65 * opening(a);
          rim.push([r * Math.sin(a), -0.839 + opening(a), 0.705 * r * Math.cos(a)]);
        }
        const bound = new T.CatmullRomCurve3(rim.slice(0, -1).map((p) => new T.Vector3(...p)), true);
        add(new T.TubeGeometry(bound, 160, 0.012, 6, true), cream, 0, 0, 0);
        for (const s of [-1, 1])
          line(
            dress,
            0.02,
            [0, -0.403, 0.388],
            [s * 0.21, -0.608, 0.465],
            [s * 0.44, -0.833, 0.545],
          );
      } else if (outfit === "围裙洋装") {
        ball(cream, 0, -0.87, 0.451, 0.468, 0.394, 0.116);
        for (let i = -5; i <= 5; i++)
          ball(
            cream,
            0.454 * Math.sin(i * 0.27),
            -0.877 - 0.368 * Math.cos(i * 0.27),
            0.475,
            0.062,
            0.062,
            0.06,
          );
      } else if (outfit === "芭蕾裙") {
        gather(cream, -0.92, 0.327, 0.55, 0.8, 22);
        gather(ribbon, -0.841, 0.316, 0.56, 0.852, 19);
        gather(dress, -0.76, 0.285, 0.57, 0.884, 16);
      } else {
        gather(cream, -1.06, 0.226, 0.61, 0.814, 24);
        gather(dress, -0.805, 0.371, 0.573, 0.867, 14);
      }
    }
    for (const s of [-1, 1]) {
      if (outfit !== "水手服" && outfit !== "背带裤")
        ball(cream, s * 0.2, -0.467, 0.459, 0.245, 0.12, 0.08, s * 0.4);
    }
    const garment = root.children.slice(garmentStart).filter((o) => o.isMesh);
    root.updateMatrixWorld(true);
    const ray = new T.Raycaster();
    function clothZ(x, y, side = 1) {
      ray.set(new T.Vector3(x, y, side * 3), new T.Vector3(0, 0, -side));
      return ray.intersectObjects(garment, false)[0]?.point.z ?? side * 0.36;
    }
    if (outfit === "水手服") {
      // A short square sailor flap wraps onto the back, with a fine stitched edge.
      const pts = [], ix = [];
      for (let j = 0; j <= 5; j++)
        for (let i = 0; i <= 8; i++) {
          const y = -0.34 - j * 0.09, x = (i / 8 - 0.5) * (0.67 + j * 0.015);
          pts.push(x, y, clothZ(x, y, -1) - 0.015);
          const k = j * 9 + i;
          if (j && i) ix.push(k, k - 1, k - 9, k - 1, k - 10, k - 9);
        }
      const flap = new T.BufferGeometry();
      flap.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
      flap.setAttribute("uv", new T.Float32BufferAttribute(
        Array.from({length: 54}, (_, k) => [(k % 9) / 8, Math.floor(k / 9) / 5]).flat(), 2));
      flap.setIndex(ix);
      flap.computeVertexNormals();
      const panel = add(flap, cream, 0, 0, 0);
      panel.material = panel.material.clone();
      panel.material.side = T.DoubleSide;
      const stitch = [];
      for (let j = 0; j <= 20; j++) {
        const x = -0.358 + j * 0.0358, y = -0.76;
        stitch.push([x, y, clothZ(x, y, -1) - 0.027]);
      }
      line(dress, 0.008, ...stitch);
    }
    if (outfit !== "背带裤")
      satin(0, -0.565, clothZ(0, -0.565) + 0.006, 0.89);
    if (!["披肩发", "大波浪"].includes(style))
      satin(0, -0.752, clothZ(0, -0.752, -1) - 0.007, 1.32, -1);
    const gold = "#f4cd85";
    const charmStart = root.children.length;
    if (recipe.charm === "heart") {
      for (const s of [-1, 1])
        ball(ribbon, s * 0.059, -0.968, 0.551, 0.089, 0.143, 0.04, -s * 0.61);
    } else if (recipe.charm === "moon") {
      for (let i = 0; i < 18; i++) {
        let a = 1.05 + i * 0.235;
        ball(
          gold,
          0.125 * Math.cos(a),
          -0.969 + 0.125 * Math.sin(a),
          0.559,
          0.014 + 0.037 * Math.sin(i * 0.184),
          0.035,
          0.021,
        );
      }
    } else {
      for (let i = 0; i < 5; i++) {
        let a = i * 1.257;
        ball(
          gold,
          0.065 * Math.sin(a),
          -0.965 + 0.065 * Math.cos(a),
          0.56,
          0.039,
          0.104,
          0.025,
          -a,
        );
      }
    }
    for (const part of root.children.slice(charmStart)) {
      if (outfit === "斗篷" || outfit === "芭蕾裙") {
        part.position.y += outfit === "斗篷" ? -0.056 : 0.185;
        part.scale.multiplyScalar(0.75);
      }
      part.scale.z = Math.min(part.scale.z, 0.020);
      part.position.z = clothZ(part.position.x, part.position.y) + 0.012;
    }
    scene.add(new T.HemisphereLight(0xfff9f3, 0xf2d7e0, 1.84));
    const l = new T.DirectionalLight(0xfff6ee, 1.72);
    l.position.set(-3, 5, 4);
    const rim = new T.DirectionalLight(0xffecd4, 2.25);
    rim.position.set(3, 3, -4);
    scene.add(rim);
    scene.add(l);
    const draw = () => renderer.render(scene, cam);
    draw();
    function angle(y) {
      root.rotation.y = y;
      draw();
    }
    function detail(mode, { immediate = false } = {}) {
      cancelAnimationFrame(frame);
      const target = [1, 1.655, 2.06][mode],
        offset = [0, -0.56, 0.91][mode];
      if (immediate) {
        cam.zoom = target;
        cam.updateProjectionMatrix();
        root.position.y = offset;
        draw();
        return;
      }
      const from = cam.zoom,
        base = root.position.y,
        start = performance.now();
      function animate(now) {
        const t = 1 - Math.pow(1 - Math.min(1, (now - start) / 350), 3);
        cam.zoom = from + (target - from) * t;
        cam.updateProjectionMatrix();
        root.position.y = base + (offset - base) * t;
        draw();
        if (t < 1) frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    }
    let last, frame;
    canvas.onpointerdown = (e) => {
      cancelAnimationFrame(frame);
      last = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (last != null) {
        root.rotation.y += (e.clientX - last) * 0.014;
        last = e.clientX;
        draw();
      }
    };
    canvas.onlostpointercapture = () => (last = null);
    function front() {
      cancelAnimationFrame(frame);
      root.rotation.y %= Math.PI * 2;
      if (Math.abs(root.rotation.y) > Math.PI)
        root.rotation.y -= Math.sign(root.rotation.y) * Math.PI * 2;
      function step() {
        root.rotation.y *= 0.8;
        draw();
        if (Math.abs(root.rotation.y) > 0.001)
          frame = requestAnimationFrame(step);
      }
      step();
    }
    return {
      angle,
      rotation: () => root.rotation.y,
      detail,
      front,
      dispose() {
        cancelAnimationFrame(frame);
        scene.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
        eyeMap.dispose();
        map.dispose();
        renderer.dispose();
        canvas.onpointerdown =
          canvas.onpointermove =
          canvas.onlostpointercapture =
            null;
      },
    };
  }
  function validate(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("Expected a recipe");
    const { properties, required } = tool.parameters;
    for (const key of required) {
      if (!Object.hasOwn(input, key)) throw new TypeError("Missing " + key);
    }
    const recipe = {};
    for (const [key, value] of Object.entries(input)) {
      if (!Object.hasOwn(properties, key) || typeof value !== "string") throw new TypeError("Unexpected field or type");
      const rule = properties[key];
      if (rule.enum && !rule.enum.includes(value)) throw new RangeError(key);
      if (rule.maxLength && (!value.trim() || Array.from(value).length > rule.maxLength)) throw new RangeError(key);
      recipe[key] = value;
    }
    return fitRecipe(recipe);
  }
  return { tool, view, choices, validate, fitRecipe };
})();
