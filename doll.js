// Parametric cotton doll. Requires THREE as a browser global.
window.Cotton = (() => {
  const palettes = {
    noel: ["#4a3027","#fff6e6","#9e1735","#204c3f"],
    fir: ["#382727","#fff6e6","#184b40","#a41c35"],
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
        hood: { type: "string", enum: ["cat", "bunny", "bear", "santa", "none"] },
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
    outfit: ["蕾丝裙", "水手服", "背带裤", "围裙洋装", "斗篷", "芭蕾裙", "圣诞裙"],
  };
  for (const [k, list] of Object.entries(choices))
    tool.parameters.properties[k] = { type: "string", enum: list };
  tool.description +=
    " 分别选择发色color、发型style、表情mood和服装outfit，高丸子使用无帽搭配。";
  function fitRecipe(recipe) {
    return recipe.style === "高丸子" && recipe.hood !== "none"
      ? { ...recipe, hood: "none" }
      : recipe;
  }
  let clothPattern;
  function getClothPattern() {
    if (clothPattern) return clothPattern;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const pen = canvas.getContext("2d");
    let seed = 4587;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 48000; i++) {
      pen.fillStyle = "rgba(69,42,26," + rand() * 0.133 + ")";
      pen.fillRect(rand() * 256, rand() * 256, 1, 1 + rand() * 3);
    }
    // Keep the original seed sequence for the doll's fibers on every rebuild.
    return clothPattern = { canvas, seed };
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
    const rig = new T.Group(), hat = new T.Group(), tails = [], patches = [];
    scene.add(rig);
    rig.add(root);
    root.add(hat);
    // Reparent existing meshes around a sewn attachment point, preserving rest pose.
    function hinge(start,x,y,side,weight){
      const pivot=new T.Group();
      pivot.position.set(x,y,0);
      for(const part of root.children.slice(start)){
        part.position.sub(pivot.position);
        pivot.add(part);
      }
      root.add(pivot);
      tails.push([pivot,side,weight]);
    }
    function attachToHat(start) {
      hat.add(...root.children.slice(start));
    }
    const { style, mood = "撒娇", outfit = "蕾丝裙" } = recipe,
      hair = shades[recipe.color] || base,
      santa = recipe.hood === "santa",
      festive = outfit === "圣诞裙",
      hasHat = recipe.hood !== "none",
      bonnet = hasHat && !santa,
      snow = "#fffaf0",
      winter = recipe.palette === "fir" ? "#184b40" : "#9e1735";
    const { canvas: cloth, seed: startingSeed } = getClothPattern();
    let seed = startingSeed;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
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
    const openHood = bonnet && looseHair;
    // Keep the face opening unchanged; the nape has a real hem for loose hair.
    const hoodFloor = (rear) => -0.56 + 0.29 * T.MathUtils.smoothstep(rear, -0.48, 0.22);
    const hoodScale = { x: 1.27, y: 1.11, centerY: 0.55, centerZ: -0.12 };
    const hoodRadiusAt = (y) => Math.sqrt(Math.max(0, 1 - ((y - hoodScale.centerY) / hoodScale.y) ** 2));
    const bunOpenings = bonnet && style === "双丸子";
    const bunSeat = { y: 1.02, z: -0.15, ry: 0.417, rz: 0.451 };
    const inBunOpening = (y, z) =>
      ((y - bunSeat.y) / bunSeat.ry) ** 2 + ((z - bunSeat.z) / bunSeat.rz) ** 2 - 1;
    // Clip the actual fabric triangles at the hair openings rather than hide the overlap.
    function bonnetWithBunOpenings() {
      const shell = new T.SphereGeometry(1, 80, 56);
      const { position, uv } = shell.attributes;
      const positions = [], normals = [], uvs = [];
      const getPoint = (i) => ({
        p: new T.Vector3().fromBufferAttribute(position, i),
        u: new T.Vector2().fromBufferAttribute(uv, i),
      });
      const distance = ({ p }) => inBunOpening(
        hoodScale.centerY + hoodScale.y * p.y, hoodScale.centerZ + p.z);
      function edge(a, b, da, db) {
        const t = da / (da - db);
        return { p: a.p.clone().lerp(b.p, t).normalize(), u: a.u.clone().lerp(b.u, t) };
      }
      function write({ p, u }) {
        positions.push(...p.toArray());
        normals.push(...p.toArray());
        uvs.push(...u.toArray());
      }
      for (let i = 0; i < shell.index.count; i += 3) {
        const triangle = [0, 1, 2].map((k) => getPoint(shell.index.getX(i + k)));
        const d = triangle.map(distance), kept = [];
        for (let k = 0; k < 3; k++) {
          const next = (k + 1) % 3;
          if (d[k] >= 0) kept.push(triangle[k]);
          if ((d[k] >= 0) !== (d[next] >= 0)) kept.push(edge(triangle[k], triangle[next], d[k], d[next]));
        }
        for (let k = 1; k < kept.length - 1; k++) {
          write(kept[0]); write(kept[k]); write(kept[k + 1]);
        }
      }
      const fitted = new T.BufferGeometry();
      fitted.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      fitted.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
      fitted.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      return fitted;
    }
    const shellStart=root.children.length;
    if (openHood) {
      const hood = new T.SphereGeometry(1, 64, 38);
      const pos = hood.attributes.position;
      const point = (a, t) => {
        const f = hoodFloor(Math.sin(a));
        const theta = Math.acos((f - hoodScale.centerY) / hoodScale.y) * t;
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
      const shell = add(hood, cream, 0, hoodScale.centerY, hoodScale.centerZ);
      shell.scale.set(hoodScale.x, hoodScale.y, 1);
      const binding = [];
      for (let i = 0; i <= 48; i++) {
        const [x, y, z] = point(-0.38 + i * (Math.PI + 0.76) / 48, 1);
        binding.push([hoodScale.x * x, hoodScale.centerY + hoodScale.y * y, hoodScale.centerZ + z]);
      }
      line(cream, 0.022, ...binding);
    } else if (bunOpenings) {
      const shell = add(bonnetWithBunOpenings(), cream, 0, hoodScale.centerY, hoodScale.centerZ);
      shell.scale.set(hoodScale.x, hoodScale.y, 1);
      for (const side of [-1, 1]) {
        const points = Array.from({ length: 64 }, (_, i) => {
          const a = i * Math.PI / 32, y = bunSeat.y + bunSeat.ry * Math.sin(a);
          const z = bunSeat.z + bunSeat.rz * Math.cos(a);
          const r = hoodRadiusAt(y);
          return new T.Vector3(side * hoodScale.x * Math.sqrt(Math.max(0, r * r - (z - hoodScale.centerZ) ** 2)), y, z);
        });
        const rim = new T.CatmullRomCurve3(points, true);
        add(new T.TubeGeometry(rim, 96, 0.019, 8, true), cream, 0, 0, 0);
      }
    } else {
      ball(bonnet ? cream : hair, 0, 0.55, -0.12, 1.27, 1.11, 1);
    }
    if(bonnet)attachToHat(shellStart);
    ball(hair, 0, 0.49, 0.23, 1.13, 0.98, 0.87);
    const face=ball(skin, 0, 0.36, 0.49, 1.02, 0.83, 0.78);
    face.updateMatrix();
    face.geometry=sphere.clone().applyMatrix4(face.matrix);
    face.scale.setScalar(1);face.position.set(0,0,0);
    function cheekPatch(geo){
      const attr=geo.attributes.position,indices=[];
      for(let i=0;i<attr.count;i++){
        const x=attr.getX(i),y=attr.getY(i);
        if(attr.getZ(i)<.65)continue;
        const d=((Math.abs(x)-.64)/.37)**2+((y-.14)/.255)**2;
        if(d<1)indices.push([i*3,(1-d)**2,Math.sign(x)]);
      }
      if(indices.length)patches.push({geo,attr,indices,base:attr.array.slice()});
    }
    const restNormals=face.geometry.attributes.normal.array.slice();
    cheekPatch(face.geometry);
    const hairFibers = { positions: [], colors: [] };
    const hatFibers = { positions: [], colors: [] };
    function fluff({ positions, colors }, x, y, z, a, b, d, n, c, opening = false) {
      const col = new T.Color(c);
      for (let i = 0; i < n; i++) {
        const phi=rand()*Math.PI*2,vy=2*rand()-1,r=Math.sqrt(1-vy*vy);
        const v=new T.Vector3(r*Math.cos(phi),vy,r*Math.sin(phi)), k=1+rand()*.027;
        if (bunOpenings && positions === hatFibers.positions && inBunOpening(y + b * v.y, z + d * v.z) < 0) continue;
        if (opening && y + b * v.y < hoodFloor(-v.z / (Math.hypot(v.x, v.z) || 1))) continue;
        positions.push(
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
    fluff(bonnet ? hatFibers : hairFibers, 0, 0.55, -0.12, 1.27, 1.11, 1,
      32000, bonnet ? cream : hair, openHood);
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
              hairFibers.positions.push(...q.toArray(), ...end.toArray());
              const col = new T.Color(c).lerp(
                new T.Color(0xffeddb),
                rand() * 0.069,
              );
              hairFibers.colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
            }
          }
          v.push(...pt.toArray());
          uv.push(j / m, t);
          const k = i * (m + 1) + j;
          if (i * j) idx.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1);
        }
      }
      const geo = new T.BufferGeometry();
      geo.userData.ringSize = m + 1;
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
      stitchTone = new T.Color(bonnet ? cream : hair).multiplyScalar(0.63);
    for (let j = openHood?17:0; j < 82; j++) {
      const a = -1.35 + j * 0.034;
      for (const d of [0, 0.019])
        thread.push(
          0,
          0.55 + 1.118 * Math.sin(a + d),
          -0.12 - 1.008 * Math.cos(a + d),
        );
    }
    const seamStart=root.children.length;
    const seamGeo = new T.BufferGeometry();
    seamGeo.setAttribute("position", new T.Float32BufferAttribute(thread, 3));
    root.add(
      new T.LineSegments(
        seamGeo,
        new T.LineBasicMaterial({ color: stitchTone }),
      ),
    );
    // A tiny ribbon fastens the bonnet seam at the nape.
    if (bonnet) {
      satin(0,.105,-1.047,.91,-1);
      for(const side of [-1,1]){
        const stitch=[];
        for(let i=0;i<=30;i++){
          const a=i*.024, y=.11+.18*a*a, x=side*1.08*Math.sin(a);
          stitch.push([x,y,-.129-Math.sqrt(1-(x/1.27)**2-((y-.55)/1.11)**2)]);
        }
        line("#d2b38b",.009,...stitch);
      }
    }
    if(bonnet)attachToHat(seamStart);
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
      const earStart=root.children.length;
      const bunny = recipe.hood === "bunny",
        cat = recipe.hood === "cat";
      if (bonnet && cat) {
        // Soft triangular ears with a rolled edge.
        const ear = ball(cream,s*.922,1.386,-.065,.315,.392,.256,-s*.42);
        const shell=sphere.clone(),v=shell.attributes.position;
        for(let i=0;i<v.count;i++)v.setX(i,v.getX(i)*(1-.62*v.getY(i)));
        shell.computeVertexNormals();ear.geometry=shell;
        ball(pink,s*.955,1.445,.108,.158,.23,.08,-s*.42).geometry=shell;
      } else if (bonnet) {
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

      if(bonnet)attachToHat(earStart);
      let looseStart = root.children.length;
      if (style === "披肩发" || style === "大波浪" || style === "短波波") {
        const bob = style === "短波波",
          wave = style === "大波浪";
        for (let j = 0; j < 6; j++) {
          const a = (j + 0.2) * 0.28;
          const strand = ball(hair, s * 1.05 * Math.cos(a), bob ? 0.24 : -.038+.045*Math.cos(a*3),
            -0.83 * Math.sin(a), 0.28, bob ? .72 : 1.04-.055*Math.cos(4*a), 0.32, s * 0.04);
          if (openHood) {
            strand.updateMatrix();
            const fitted = strand.geometry.clone().applyMatrix4(strand.matrix);
            const pos = fitted.attributes.position;
            for (let k = 0; k < pos.count; k++) {
              const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k) - hoodScale.centerZ;
              const q = Math.hypot(x / hoodScale.x, z);
              const rear = -z / (q || 1);
              const floor = hoodFloor(rear);
              // Keep hair inside the actual shell *and* its binding at the nape.
              // Let it fan out gradually below the hem, not against the seam.
              const exitDepth = Math.max(0, floor - y);
              const tuck = T.MathUtils.smoothstep(rear, -0.72, -0.30)
                * (1 - T.MathUtils.smoothstep(exitDepth, 0.13, 0.45));
              const clearance = 0.067;
              const inner = Math.max(0, hoodRadiusAt(Math.max(y, floor)) - clearance);
              const hairExit = 0.18 * T.MathUtils.smoothstep(exitDepth, 0.10, 0.40);
              const fold = T.MathUtils.lerp(1, Math.min(1, (inner + hairExit) / (q || 1)), tuck);
              pos.setXYZ(k, x * fold, y, z * fold + hoodScale.centerZ);
            }
            fitted.computeVertexNormals();
            strand.geometry = fitted;
            strand.position.set(0, 0, 0);
            strand.rotation.set(0, 0, 0);
            strand.scale.set(1, 1, 1);
          }
        }
        // These roots are tucked under the hood; keep them fixed when loose ends swing.
        if (openHood) looseStart = root.children.length;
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
                [s * (0.86 + i * 0.13), 0.77, openHood ? 0.51 : 0.12],
                [s * (0.98 + i * 0.14), 0.04, openHood ? 0.50 : 0.37],
                [s * (0.91 + i * 0.15), -0.36, 0.43],
                [s * (1.07 + i * 0.14), -0.73, 0.34],
                [s * (0.87 + i * 0.16), -1.06, 0.35],
              ],
              0.175,
            );
      }
      if(looseHair)hinge(looseStart,0,.55,s,.22);
      const tailStart=root.children.length;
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

        ball(ribbon,s*1.248,.519,.086,.149,.112,.194);
        satin(s * 1.248, 0.515, 0.274, 0.81);
      }
      if (style === "双丸子" || (style === "高丸子" && s === 1)) {
        const x = style === "高丸子" ? 0 : s * 1.19,
          y = x ? 1.02 : 1.57;
        ball(hair, x, y, -0.15, 0.437, 0.396, 0.427);
        for (let i = -1; i <= 1; i++)
          ball(hair, x + i * 0.16, y, 0.056, 0.218, 0.34, 0.218, 0.55);
        const knotZ=x?.24:.593;
        ball(ribbon,x,y-.212,knotZ-.062,.111,.088,.091);
        satin(x, y - 0.212, knotZ, 0.78);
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
        } else {
          lock([[s*.998,.16,.15],[s*1.083,-.306,.217],[s*1.106,-.64,.328],[s*1.061,-.943,.373]],.244,.92);
        }
        const knot=braid?.41:.374;
        ball(hair,s*1.06,-.96,knot,.116,.184,.117,s*.25);
        ball(ribbon,s*1.06,-.856,knot,.149,.062,.137);
        satin(s*1.06,-.855,knot+.134,.673);
      }

      if(["双马尾","麻花辫","低双辫"].includes(style)){
        hinge(tailStart,s*1.05,style==="双马尾"?.61:.16,s,1);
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
      // Fit individual embroidery stitches against the ellipsoid of the face.
      const faceStart=root.children.length;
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
      for(const part of root.children.slice(faceStart)){
        if(part.material.map===eyeMap)continue;
        const colour=part.material.color.getHexString();
        const lift=colour==="ffac9d"?.002:colour==="ce7674"?.029:
          colour==="fffdf6"?.053:colour==="efaba7"?.032:
          colour==="a4d5ef"?.027:colour==="96cceb"?.021:colour==="2b2129"?.023:.009;
        if(part.geometry===sphere)part.geometry=sphere.clone();
        part.updateMatrix();
        const g=part.geometry.applyMatrix4(part.matrix),v=g.attributes.position;
        // Centre each tubular cross-section on the fabric rather than a flat decal.
        const count = g.type === "TubeGeometry" ? g.parameters.radialSegments + 1
          : g.userData.ringSize ?? v.count;
        for(let start=0;start<v.count;start+=count){
          let average=0;
          for(let i=start;i<start+count;i++) average+=v.getZ(i)/count;
          for(let i=start;i<start+count;i++){
            const x=v.getX(i),y=v.getY(i);
            const z=.49+.78*Math.sqrt(Math.max(.01,1-(x/1.02)**2-((y-.36)/.83)**2));
            v.setZ(i,z+lift+(v.getZ(i)-average)*(part===blush?.26:.8));
          }
        }
        part.position.set(0,0,0);part.scale.setScalar(1);part.rotation.set(0,0,0);g.computeVertexNormals();cheekPatch(g);
      }
      const footStart=root.children.length;
      ball(cream, s * 0.284, -1.316, 0.142, 0.228, 0.387, 0.252);
      const shoe = { x: s * 0.29, y: -1.55, z: 0.202, rx: 0.268, ry: 0.222, rz: 0.345 };
      ball(dress, shoe.x, shoe.y, shoe.z, shoe.rx, shoe.ry, shoe.rz);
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
      for (let i = -3; i <= 3; i++) {
        const x = shoe.x + i * 0.049, y = -1.655;
        const front = Math.sqrt(1 - ((x - shoe.x) / shoe.rx) ** 2 - ((y - shoe.y) / shoe.ry) ** 2);
        ball(cream, x, y, shoe.z + shoe.rz * front + 0.004, 0.012, 0.007, 0.01);
      }
      hinge(footStart,s*.284,-1.16,s,.72);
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
    const capStart = root.children.length;
    // Each row describes a cross-section of the soft cap, from cuff to tip.
    if (santa) {
      const rows = [
        [0,1.15,1.13,.96,0],[0,1.35,1.06,.92,.04],
        [.036,1.61,.924,.805,.095],[.128,1.87,.765,.675,.17],
        [.305,2.096,.595,.515,.33],[.564,2.243,.425,.378,.68],
        [.86,2.247,.328,.32,1.24],[1.113,2.089,.244,.242,2.07],
        [1.253,1.862,.157,.169,2.62],[1.32,1.58,.067,.08,2.98],
        [1.33,1.46,.001,.001,3.08]
      ];
      const curves=rows[0].map((_,k)=>new T.CatmullRomCurve3(rows.map((r,i)=>new T.Vector3(i,r[k],0))));
      const pts=[],uv=[],faces=[];
      for(let i=0;i<=72;i++){
        const t=i/72,[x,y,w,d,bend]=curves.map(q=>q.getPoint(t).y);
        for(let j=0;j<=96;j++){
          const a=j*Math.PI/48,pleat=1+.024*Math.sin(11*a+4*t)+.012*Math.cos(6*a-8*t);
          const dx=w*pleat*Math.sin(a);
          pts.push(x+dx*Math.cos(bend),y-dx*Math.sin(bend),-.09+d*pleat*Math.cos(a)+.22*t*t);
          uv.push(j/96,t);
          const k=i*97+j;
          if(i*j)faces.push(k-98,k-97,k,k-98,k,k-1);
        }
      }
      const cap=new T.BufferGeometry();
      cap.setAttribute('position',new T.Float32BufferAttribute(pts,3));
      cap.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      cap.setIndex(faces);cap.computeVertexNormals();
      add(cap,winter,0,0,0);
      const crown=cap.attributes.position;
      for(let j=0;j<96;j++){
        const k=9*97+j;
        const dot=new T.Vector3().fromBufferAttribute(crown,k);
        const normal=new T.Vector3().fromBufferAttribute(cap.attributes.normal,k);
        dot.addScaledVector(normal,.006);
        ball(j%4===0?"#edcd92":snow,dot.x,dot.y,dot.z,.013,.013,.013);
      }
      for(let i=0;i<68;i++){
        const a=i*Math.PI/34,x=1.056*Math.sin(a),y=1.269+.042*Math.sin(a)-.03*Math.cos(a),z=1.035*Math.cos(a)-.045;
        ball(snow,x,y,z,.166,.172+.009*Math.cos(7*a),.166);
        fluff(hatFibers,x,y,z,.169,.178,.169,280,snow);
      }
      ball(snow,1.33,1.41,.123,.252,.263,.257);
      fluff(hatFibers,1.33,1.41,.123,.261,.27,.267,6900,snow);
      for(const [x,y,r] of [[-.928,1.34,.91],[-.72,1.44,.12],[-.502,1.325,-.93]]){
        ball('#245645',x,y,1.008,.086,.184,.046,r);
      }
      for(const [x,y] of [[-.838,1.236],[-.685,1.26],[-.762,1.138]]){
        ball('#991831',x,y,1.092,.087,.088,.073);
        ball('#ffd8ae',x-.024,y+.028,1.159,.016,.015,.012);
      }
    }
    if(santa)attachToHat(capStart);
    // Hair stays on the head while either kind of hat moves. Upload each fiber once.
    const fiberMaterial = new T.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.44,
    });
    function addFibers(parent, { positions, colors }) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      parent.add(new T.LineSegments(geometry, fiberMaterial));
    }
    addFibers(root, hairFibers);
    if (hasHat) addFibers(hat, hatFibers);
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
      const tiered = festive || ["蕾丝裙", "芭蕾裙"].includes(outfit);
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
            const path = Array.from({length:113},(_,k)=>new T.Vector3(...hem(s*k*Math.PI/112,.054+j*.086)));
            add(new T.TubeGeometry(new T.CatmullRomCurve3(path),112,.014,6,false),cream,0,0,0);
            if(j)continue;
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
      } else if (festive) {
        gather(cream,-1.037,.274,.61,.862,23);
        gather(dress,-.703,.49,.542,.88,16);
        for(let j=0;j<64;j++){
          const a=j*Math.PI/32,r=.856+.02*Math.sin(16*a);
          ball(snow,r*Math.sin(a),-1.189+.01*Math.cos(a*16),.78*r*Math.cos(a),.078,.076,.078);
        }
        const belt=add(new T.CylinderGeometry(.574,.625,.115,64),ribbon,0,-.755,0);
        belt.scale.z=.8;
        for(const s of [-1,1]){
          ball(snow,s*.285,-1.399,.161,.252,.072,.254);
          for(let j=0;j<10;j++){
            const a=j*Math.PI/5;
            ball(snow,s*.674+.172*Math.cos(a),-.758+s*.092*Math.cos(a),.166+.21*Math.sin(a),.069,.069,.069);
          }
        }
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
    // Fine lace eyelets on the underskirt, following the scalloped hem.
    if (outfit==="蕾丝裙"||outfit==="芭蕾裙"){
      const n=outfit==="蕾丝裙"?24:22;
      for(let i=0;i<n;i++){
        const a=(i+.5)*2*Math.PI/n, r=outfit==="蕾丝裙"?.813:.803;
        const loop=add(new T.TorusGeometry(.039,.008,5,18),cream,r*Math.sin(a),outfit==="蕾丝裙"?-1.266:-1.226,r*.78*Math.cos(a));
        loop.rotation.y=a;
        ball("#e5c48a",r*Math.sin(a),loop.position.y-.039,r*.78*Math.cos(a),.015,.015,.015);
      }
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
    if (!looseHair)
      satin(0, -0.752, clothZ(0, -0.752, -1) - 0.007, 1.32, -1);
    if(outfit==="围裙洋装"||outfit==="背带裤"){
      const pocket=[];
      for(let k=0;k<=28;k++){
        const x=.205*Math.cos(k*Math.PI/28),y=-.918-.178*Math.sin(k*Math.PI/28);
        pocket.push([x,y,clothZ(x,y)+.01]);
      }
      line(outfit==="背带裤"?cream:ribbon,.009,...pocket);
    }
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
    if(festive){
      // Stitch little snowflakes directly onto the pleats.
      for(const side of [-1,1])for(const x of [.334,.545]){
        const cx=x*side,cy=x<.4?-.982:-1.026;
        for(let j=0;j<3;j++){
          const a=j*Math.PI/3,trail=[];
          for(let i=-3;i<=3;i++){
            const u=cx+.017*i*Math.sin(a),v=cy+.017*i*Math.cos(a);
            trail.push([u,v,clothZ(u,v)+.009]);
          }
          line(snow,.008,...trail);
        }
      }
      const z = clothZ(0, -.622) + .056;
      ball("#d99c49",0,-.622,z,.071,.075,.071);
      ball("#fff3c5",-.02,-.602,z+.068,.018,.018,.009);
    }
    const full=santa ? .824 : 1,center=santa ? -.331 : 0;
    root.scale.setScalar(full);root.position.y=center;
    scene.add(new T.HemisphereLight(0xfff9f3, 0xf2d7e0, 1.84));
    const l = new T.DirectionalLight(0xfff6ee, 1.72);
    l.position.set(-3, 5, 4);
    const rim = new T.DirectionalLight(0xffecd4, 2.25);
    rim.position.set(3, 3, -4);
    scene.add(rim);
    scene.add(l);
    const draw = () => renderer.render(scene, cam);
    draw();
    // Three restores its internal state, but doesn't draw an idle viewer.
    canvas.addEventListener("webglcontextrestored", draw);
    function angle(y) {
      cancelAnimationFrame(frame);
      root.rotation.y = y;
      draw();
    }
    function detail(mode, { immediate = false } = {}) {
      cancelAnimationFrame(zoomFrame);
      const target = [1, 1.655/full, 2.06/full][mode],
        offset = [center, -0.56*full, 0.91*full][mode];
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
        if (t < 1) zoomFrame = requestAnimationFrame(animate);
      }
      zoomFrame = requestAnimationFrame(animate);
    }
    // Gestures operate in doll space, independent of the current zoom and crop.
    let frame, zoomFrame, motion, hold, drag, lastTime;
    const touches=new Map(), clamp=T.MathUtils.clamp;
    const spring=()=>({x:0,v:0,to:0});
    const lift=spring(), lean=spring(), swing=spring(), cap=spring(), squash=spring();
    const cheeks=[spring(),spring()];
    const springs=[lift,lean,swing,cap,squash,...cheeks];
    const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    function tick(now){
      motion=0;
      let dt=lastTime?Math.min(.55,(now-lastTime)/1000):.016;
      lastTime=now;
      // Small integration steps keep the impact stable even on slower devices.
      while(dt>0){
        const h=Math.min(dt,.008);
        for(const a of springs){
          const k=a===swing?95:a===lift?180:320;
          const damping=reduced?38:a===swing?8:a===lift&&!a.to?5:22;
          a.v+=((a.to-a.x)*k-a.v*damping)*h;
          a.x+=a.v*h;
          if(a===lift && a.x<0){
            squash.v=Math.min(1.9,-a.v*.38);
            a.x=0;a.v=reduced?0:-a.v*.24;
          }
          if(Math.abs(a.x-a.to)<.0006 && Math.abs(a.v)<.014){a.x=a.to;a.v=0}
        }
        dt-=h;
      }
      rig.rotation.z=lean.x;
      // Pull back slightly to leave room for the cap during a lift.
      const retreat=cam.zoom===1?1-.42*lift.x-.46*cap.x:1;
      rig.scale.set(1+squash.x*.58,1-squash.x,1).multiplyScalar(retreat);
      rig.position.y=.85*lift.x-1.77*squash.x;
      hat.position.y = cap.x;
      for(const [pivot,side,weight] of tails){
        pivot.rotation.z=weight*clamp(swing.x+side*(lift.x*.16+squash.x),-.23,.23);
      }
      for(const patch of patches){
        const {attr,base,indices}=patch;
        const l=cheeks[0].x,r=cheeks[1].x;
        if(patch.l===l && patch.r===r)continue;
        patch.l=l;patch.r=r;
        for(const [i,w,s] of indices){
          const p=w*(s<0?l:r);
          attr.array[i]=base[i]+s*p*.118;
          attr.array[i+1]=base[i+1]+p*.048;
          attr.array[i+2]=base[i+2]-p*.11;
        }
        attr.needsUpdate=true;
        if(patch.geo===face.geometry){
          if(l||r)patch.geo.computeVertexNormals();
          else {
            const n=patch.geo.attributes.normal;
            n.array.set(restNormals);n.needsUpdate=true;
          }
        }
      }
      draw();
      if(springs.some(a=>a.v || a.to!==a.x)) motion=requestAnimationFrame(tick);
      else lastTime=0;
    }
    function wake(){if(!motion)motion=requestAnimationFrame(tick)}
    function local(e){
      const b=canvas.getBoundingClientRect();
      const point=new T.Vector3(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height,0).unproject(cam);
      const direction = cam.getWorldDirection(new T.Vector3());
      point.addScaledVector(direction, (1 - point.z) / direction.z);
      return root.worldToLocal(point);
    }
    function emit(name){canvas.dispatchEvent(new CustomEvent("cotton-"+name))}
    function resetGesture(){
      clearTimeout(hold);
      drag=null;touches.clear();
      if(!motion && !springs.some(a=>a.to||a.v||a.x))return;
      for(const a of springs)a.to=0;
      wake();
    }
    const canWearHat = recipe.style !== "高丸子";
    function showLetter() {
      clearTimeout(hold);
      drag.kind = "letter";
      navigator.vibrate?.([24, 75, 34]);
      emit("letter");
    }
    canvas.onpointerdown = (e) => {
      if (e.button !== 0 || touches.size >= 2) return;
      const p = local(e), x = Math.abs(p.x), front = Math.cos(root.rotation.y) > .87;
      const side = p.x < 0 ? 0 : 1;
      const cheek = front && x > .37 && x < .96 && Math.abs(p.y - .16) < .22;
      if (drag && (!cheek || drag.kind !== "cheek" || drag.side === side)) return;
      canvas.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, { x: e.clientX, side });
      if (drag) {
        cheeks[0].to = cheeks[1].to = .65;
        wake();
        return;
      }
      cancelAnimationFrame(frame);
      const kind = cheek ? "cheek"
        : front && x < .47 && p.y < -.44 && p.y > -1.15 ? "heart"
        : front && x < 1.33 && p.y > 1.20 ? "hat" : "turn";
      drag = { kind, start: e.timeStamp, x: e.clientX, y: e.clientY, side, angle: root.rotation.y };
      if (cheek) {
        cheeks[side].to = .72;
        wake();
      }
      if (kind === "heart") hold = setTimeout(showLetter, 460);
    };
    canvas.onpointermove = (e) => {
      const touch = touches.get(e.pointerId);
      if (!drag || !touch || drag.kind === "letter") return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      const unit = 4 / canvas.getBoundingClientRect().width / cam.zoom;
      if (drag.kind === "cheek") {
        cheeks[touch.side].to = clamp(.72 + (e.clientX - touch.x) * (touch.side ? 1 : -1) * unit * 2, .12, 1.26);
      } else {
        if (!drag.axis) {
          if (Math.hypot(dx, dy) < 6) return;
          clearTimeout(hold);
          const hatPull = drag.kind === "hat" && (hasHat ? dy < 0 : canWearHat && dy > 0);
          drag.axis = Math.abs(dx) > Math.abs(dy) ? "rotate" : hatPull ? "cap" : "lift";
        }
        if (drag.axis === "rotate") {
          const target = drag.angle + dx * .014;
          if (!reduced) swing.v = clamp(swing.v + (target - root.rotation.y) * 3, -2, 2);
          root.rotation.y = target;
        } else if (drag.axis === "cap") {
          const distance = (hasHat ? -dy : dy) * unit;
          if (hasHat) cap.to = clamp(distance, 0, .54);
          else squash.to = clamp(distance * .12, 0, .06);
          drag.swap = distance > .32;
        } else {
          lift.to = clamp(-dy * unit, 0, .48);
          squash.to = clamp(dy * unit * .23, 0, .085);
          lean.to = clamp(dx * unit * .25, -.18, .18);
          swing.to = -lean.to;
        }
      }
      wake();
    };
    function release(e) {
      const touch = touches.get(e.pointerId);
      if (!drag || !touch) return;
      touches.delete(e.pointerId);
      if (drag.kind === "cheek" && touches.size) {
        cheeks[touch.side].to = 0;
        drag.side = touches.values().next().value.side;
        wake();
        return;
      }
      const commit = e.type === "pointerup";
      const letter = commit && drag.kind === "heart" && !drag.axis && e.timeStamp - drag.start >= 460;
      const swap = commit && drag.swap;
      resetGesture();
      if (letter) emit("letter");
      else if (swap) emit("hat");
    }
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
    function front() {
      cancelAnimationFrame(frame);
      root.rotation.y %= Math.PI * 2;
      if (Math.abs(root.rotation.y) > Math.PI)
        root.rotation.y -= Math.sign(root.rotation.y) * Math.PI * 2;
      const initial=root.rotation.y,start=performance.now();
      function step(now) {
        const t=Math.min(1,(now-start)/385);
        root.rotation.y=initial*(1-t)**3;
        draw();
        if(t<1) frame=requestAnimationFrame(step);
      }
      frame=requestAnimationFrame(step);
    }
    return {
      angle,
      rotation: () => root.rotation.y,
      detail,
      front,
      resetGesture,
      dispose() {
        canvas.removeEventListener("webglcontextrestored", draw);
        clearTimeout(hold);
        cancelAnimationFrame(motion);
        canvas.onpointerup=canvas.onpointercancel=null;
        cancelAnimationFrame(zoomFrame);
        cancelAnimationFrame(frame);
        const geometries = new Set(), materials = new Set();
        scene.traverse((o) => {
          if (o.geometry) geometries.add(o.geometry);
          if (o.material) materials.add(o.material);
        });
        for (const geometry of geometries) geometry.dispose();
        for (const material of materials) material.dispose();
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
