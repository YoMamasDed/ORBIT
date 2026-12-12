const media = (name) => window.orbitaAssets?.[name] || "img/" + name;

/* Each pixel casts a perspective or orthographic ray through an oblate ellipsoid and the
   equatorial plane. Lighting, eclipse and ring shadows share the same sun. */
const planetShader = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 fragColor;
uniform vec2 size;
uniform float radius;
uniform vec3 eye;
uniform vec3 lens;
uniform float detail;
uniform float visibility;
uniform float tilt;
uniform float elevation;
uniform float rotation;
uniform float exposure;
uniform int planet;
uniform sampler2D surface;
uniform sampler2D rings;
uniform sampler2D storm;
uniform sampler2D night;
const float PI = 3.14159265359;
float sat(float v){return clamp(v,0.,1.);}
mat2 rot(float a){float c=cos(a), s=sin(a);return mat2(c,s,-s,c);}
vec3 local(vec3 v){
  v.xy=rot(-tilt)*v.xy;
  v.yz=rot(-elevation)*v.yz;
  return v;
}
float hash(vec2 p){
  vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec4 belt(float dist,float lod){
  float pos=(dist-1.11)/1.27;
  if(pos<=0.||pos>=1.)return vec4(0.);
  vec4 ring=textureLod(rings,vec2(pos,.5),lod);
  float cut=smoothstep(.04,.31,pos);
  ring.a=sat(1.-pow(1.-ring.a,1.65))*cut;
  float fine=hash(vec2(floor(dist*910.),.1))-.5;
  float grain=hash(gl_FragCoord.xy)-.5;
  float b=ring.r*1.72-.04+.13*fine+.085*grain;
  vec3 ice=mix(vec3(.34,.28,.23),vec3(1.,.945,.84),sat(b));
  ring.rgb=ice*b*1.08+vec3(.055,.058,.068);
  return ring;
}
void main() {
  vec2 px=(gl_FragCoord.xy-size*.5)/radius;
  float squash=planet==5?.921:(planet==4?.957:1.);
  vec3 ro=local(vec3(px,0.)), rd=local(vec3(0.,0.,1.));
  float nearEye=1e6;
  if(lens.z>0.){
    // Local camera origin and the direction towards the pinhole. Use the
    // closest point on the ray as origin for good precision at large distances.
    rd=local(normalize(vec3(lens.xy-gl_FragCoord.xy,lens.z)));
    vec3 cam=local(eye);
    nearEye=dot(cam,rd);
    if(nearEye<0.) discard;
    ro=cam-rd*nearEye;
  }
  vec3 light=local(normalize(vec3(-.84,.49,exposure)));
  vec3 sc=vec3(1.,1./squash,1.);
  vec3 o=ro*sc, d=rd*sc;
  float A=dot(d,d), B=dot(d,o), C=dot(o,o)-1.;
  float discriminant=B*B-A*C;
  float z=(-B+sqrt(max(0.,discriminant)))/A;
  float aa=1.3/radius;
  float edge=smoothstep(-aa,aa,discriminant);
  vec3 color=vec3(0.);
  float alpha=0.;
  float dist=abs(discriminant);
  vec3 atmos=vec3(.99,.71,.43);
  if(planet==0)atmos=vec3(.7,.74,.8);
  if(planet==2||planet==7)atmos=vec3(.28,.58,1.);
  if(planet==3)atmos=vec3(1.,.47,.24);
  if(planet==6)atmos=vec3(.38,.93,1.);
  if(discriminant>-.46) {
    vec3 pos=ro+z*rd;
    vec3 n=normalize(pos*sc*sc);
    float nl=dot(n,light);
    float nv=sat(dot(n,rd));
    float glow=pow(sat(dot(ro/max(.00001,length(ro)),light))*.9+.1,1.7);
    float haze=(planet==2 || planet==6 || planet==7) ? 1.:.46;
    float bloom=(.32*exp(-dist*26.)+.8*exp(-dist*140.)+.04*exp(-dist*7.))*glow*haze;
    if(discriminant>-aa){
      vec2 uv=vec2(atan(pos.x,pos.z)/(2.*PI)+.5-rotation,.5-asin(clamp(pos.y/squash,-1.,1.))/PI);
      vec3 tex=textureLod(surface,uv,detail).rgb;
      if(planet>=8) {
        float albedo=tex.r;
        if(planet==9) tex=vec3(1.,.73,.40)*(.85+.07*albedo);
        else if(planet==10)tex*=vec3(.85,.68,.54);
        else if(planet==11)tex*=vec3(1.,.84,.56);
      }
      float shadow=1.;
      if(planet==5) {
        vec3 bands=textureLod(storm,uv,detail).rgb;
        tex=(tex-vec3(.89,.82,.72))*2.45+vec3(.93,.778,.572);
        tex=mix(tex,bands*vec3(1.05,.94,.87),.56);
        tex=mix(vec3(dot(tex,vec3(.3,.59,.11))),tex,.86);
        tex=(tex-.74)*1.17+.727;
        tex*=mix(vec3(1.,.98,.97),vec3(.76,.81,.94),smoothstep(.59,.87,pos.y));
        float micro=hash(vec2(floor(uv.y*1800.),1.));
        tex+=(micro-.5)*.045;
        float hit=abs(light.y)>.0001?-pos.y/light.y:0.;
        if(hit>0.) {
          vec4 r=belt(length(pos+hit*light),1.6);
          shadow=1.-r.a*.88;
        }
      }
      if(planet==4)tex=(tex-.78)*1.57+vec3(.805,.737,.67);
      if(planet==6)tex=(tex-.7)*1.7+vec3(.605,.762,.791);
      if(planet==7)tex=tex*vec3(1.,1.18,1.24);
      if(planet==1)tex=(tex-.68)*1.4+vec3(.71,.605,.49);
      if(planet==0||planet==3){
        vec2 st=vec2(.00097,0.);
        float a=textureLod(surface,uv+st,0.).r-textureLod(surface,uv-st,0.).r;
        float b=textureLod(surface,uv+st.yx,0.).r-textureLod(surface,uv-st.yx,0.).r;
        nl+=clamp((a-b)*1.2,-.25,.25)*nv;
        if(planet==0) tex=(tex-.45)*1.23+vec3(.54,.51,.48);
        else tex=(tex-.4)*1.09+vec3(.48,.43,.42);
      }
      float direct=pow(max(0.,nl),.78);
      vec3 lit=tex*direct*1.125*vec3(1.,.995,.98);
      if(planet==2){
        float sea=smoothstep(.03,.14,tex.b-tex.g);
        tex=mix(tex,vec3(.03,.135,.29)+tex*.33,sea);
        vec2 wind=uv+vec2(.072+.135*rotation,0.);
        float cloud=textureLod(storm,wind,0.).r;
        float shade=textureLod(storm,wind+vec2(-.0012,-.002),0.).r;
        float glint=pow(sat(dot(reflect(-light,n),rd)),24.)*sea;
        lit=mix(tex*1.3*(1.-shade*.6)+vec3(1.,.91,.73)*glint*.49,vec3(1.36),cloud)*direct;
        lit+=textureLod(night,uv,0.).rgb*1.45*(1.-smoothstep(-.4,.12,nl));
      }
      // Soft reflected light keeps a trace of detail across the night side.
      vec3 dusk=vec3(.019,.026,.046)+.050*max(tex,vec3(0.));
      dusk+=vec3(.014,.028,.052)*(1.-smoothstep(-.86,.18,nl))*(1.-nv);
      dusk+=vec3(.095,.157,.21)*pow(1.-nv,4.)*(.92-.68*glow);
      if(planet==5)dusk+=vec3(.034,.024,.016)*smoothstep(.2,.82,-pos.y);
      float rim=pow(1.-nv,3.);
      color=dusk+lit*mix(vec3(.86,.73,.68),vec3(1.),shadow)*shadow;
      color+=pow(1.-nv,1.65)*haze*atmos*(.18+.36*glow)*smoothstep(-.32,.42,nl);
      color+=smoothstep(.9,1.,1.-nv)*atmos*glow*.23;
      color+=vec3(.18,.25,.36)*rim*.21;
      color+=atmos*bloom*.35;
    }
    alpha=edge+bloom*(1.-edge);
    color=mix(atmos,color,edge);
  }
  if(planet==5){
    float zr=-ro.y/(abs(rd.y)<.0001?.0001:rd.y);
    vec3 pr=ro+rd*zr;
    float r=length(pr);
    if(zr<nearEye && (zr>z||edge<1.) && r>1.1 && r<2.39) {
      float filterLvl=clamp(log2(700./radius)-1.4,0.,4.);
      vec4 ring=belt(r,filterLvl);
      vec3 lp=light*sc;
      float offset=max(0.,-dot(pr,lp)/dot(lp,lp));
      float eclipse=smoothstep(.967,1.022,length(pr+lp*offset));
      float sun=sat(.78-pr.x*.115+pr.z*.045);
      ring.rgb*=mix(vec3(.079,.093,.12),vec3(sun),eclipse);
      if(zr<z)ring.a*=1.-edge;
      float totalAlpha=ring.a+alpha*(1.-ring.a);
      color=(ring.rgb*ring.a+color*alpha*(1.-ring.a))/max(.001,totalAlpha);
      alpha=totalAlpha;
    }
  }
  color+=(hash(gl_FragCoord.xy)-.5)*.022;
  fragColor=vec4(color,sat(alpha)*visibility);
}`;

const planetFiles = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"];
const angles = [-0.1, 0.07, -0.286, 0.36, 0.19, 0.365, -0.69, 0.34];
const initialTurn = [0.21, -0.03, -0.05, -0.13, 0.11, -0.18, 0.18, 0.07];

function createRenderer(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = gl.createProgram();
  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  compile(
    gl.VERTEX_SHADER,
    `#version 300 es
    void main() {
      vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`,
  );
  compile(gl.FRAGMENT_SHADER, planetShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(program, i).name;
    u[name] = gl.getUniformLocation(program, name);
  }
  const textures = new Map();
  function load(name) {
    if (!textures.has(name)) {
      const row = {};
      const img = new Image();
      img.src = media(name + (name === "rings" ? ".png" : ".jpg"));
      row.ready = img.decode().then(() => {
        if (gl.isContextLost()) throw Error("Contesto grafico interrotto");
        // Bound texture memory, keeping mipmaps for distant objects.
        const limit = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
        let source = img;
        if (img.naturalWidth > limit) {
          source = document.createElement("canvas");
          source.width = limit;
          source.height = Math.round((img.naturalHeight * limit) / img.naturalWidth);
          source.getContext("2d").drawImage(img, 0, 0, source.width, source.height);
        }
        row.texture = gl.createTexture();
        if (!row.texture) throw Error("Memoria grafica insufficiente");
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, row.texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.generateMipmap(gl.TEXTURE_2D);
        if (gl.getError() !== gl.NO_ERROR) throw Error("Mappa non caricata");
        gl.bindTexture(gl.TEXTURE_2D, null);
      });
      textures.set(name, row);
    }
    return textures.get(name).ready;
  }
  function bind(key, index, name) {
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, textures.get(name).texture);
    gl.uniform1i(u[key], index);
  }
  function prepare(i) {
    const files = [i >= 8 ? "luna" : planetFiles[i]];
    if (i === 2) files.push("earth_clouds", "earth_night");
    if (i === 5) files.push("rings", "saturn2");
    return Promise.all(files.map(load));
  }
  // Probe the sunlit hemisphere only on hand-off, resize and periodic checks.
  // A black or transparent render must never replace a valid poster.
  let checked = 0;
  let previous = -1,
    prevW = 0,
    prevH = 0;
  const sample = new Uint8Array(4 * 4 * 4);
  function verify(radius, index, force) {
    if (gl.isContextLost()) return false;
    const time = performance.now(),
      w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    if (!force && previous === index && w === prevW && h === prevH && time - checked < 850) return true;
    if (!w || !h || gl.getError() !== gl.NO_ERROR) return false;
    for (const [x, y] of [
      [-0.43, 0.31],
      [-0.65, 0.04],
      [-0.24, 0.57],
    ]) {
      gl.readPixels(
        Math.floor(w * 0.5 + x * radius) - 2,
        Math.floor(h * 0.5 + y * radius) - 2,
        4,
        4,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        sample,
      );
      if (gl.getError() !== gl.NO_ERROR) return false;
      for (let j = 0; j < sample.length; j += 4) {
        if (sample[j + 3] > 185 && Math.max(sample[j], sample[j + 1], sample[j + 2]) > 30) {
          previous = index;
          checked = time;
          prevW = w;
          prevH = h;
          return true;
        }
      }
    }
    return false;
  }
  function draw(
    i,
    radius,
    tilt = angles[i],
    elevation = 0.31,
    rotation = initialTurn[i],
    exposure = 0.425,
    body = null,
    camera = null,
  ) {
    const base = i >= 8 ? "luna" : planetFiles[i];
    if (body) {
      gl.uniform3f(u.eye, -body.x / body.r, -body.y / body.r, body.z / body.r);
      gl.uniform3f(u.lens, camera.cx, camera.cy, camera.f);
    } else gl.uniform3f(u.lens, 0, 0, 0);
    const tw = base === "luna" || i === 4 || i === 5 ? 2048 : 1024;
    gl.uniform1f(u.detail, Math.max(0, Math.log2(tw / (Math.max(1, radius) * 5.5))));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.size, canvas.width, canvas.height);
    gl.uniform1f(u.radius, radius);
    gl.uniform1f(u.visibility, body?.opacity ?? 1);
    gl.uniform1f(u.tilt, tilt);
    gl.uniform1f(u.elevation, elevation);
    gl.uniform1f(u.rotation, rotation);
    gl.uniform1f(u.exposure, exposure);
    gl.uniform1i(u.planet, i);
    bind("surface", 0, base);
    bind("storm", 1, i === 5 ? "saturn2" : i === 2 ? "earth_clouds" : base);
    bind("rings", 2, i === 5 ? "rings" : base);
    bind("night", 3, i === 2 ? "earth_night" : base);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Only shade the part of the framebuffer touched by each celestial body.
  let checkedBody = -1;
  function fly(bodies, camera) {
    if (gl.isContextLost()) return false;
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const body of bodies) {
      const { id, r, x, y, z, tilt, elev, rot } = body;
      const extent = r * (id === 5 ? 2.45 : 1.16);
      if (z <= -extent) continue;
      if (z > extent) {
        // Tangents to the bounding sphere in each view plane.
        const axis = (v, center) => {
          const den = z * z - extent * extent;
          const origin = center + (camera.f * v * z) / den;
          const span = (camera.f * extent * Math.sqrt(v * v + den)) / den + 1;
          return [Math.floor(origin - span), Math.ceil(origin + span)];
        };
        const [l, right] = axis(x, camera.cx),
          [bottom, top] = axis(y, camera.cy);
        if (l >= w || bottom >= h || right <= 0 || top <= 0) continue;
        gl.scissor(
          Math.max(0, l),
          Math.max(0, bottom),
          Math.min(w, right) - Math.max(0, l),
          Math.min(h, top) - Math.max(0, bottom),
        );
      } else gl.scissor(0, 0, w, h);
      const rad = (camera.f * r) / Math.max(r, z);
      draw(id, rad, tilt, elev, rot, 0.51, body, camera);
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    // Check a small sunlit patch once on approach, never per frame.
    if (camera.probe >= 0 && camera.probe !== checkedBody) {
      const p = bodies.find((b) => b.id === camera.probe);
      if (p) {
        const x = Math.floor(camera.cx + (camera.f * (p.x - 0.32 * p.r)) / p.z);
        const y = Math.floor(camera.cy + (camera.f * (p.y + 0.12 * p.r)) / p.z);
        if (x > 2 && y > 2 && x < w - 2 && y < h - 2) {
          gl.readPixels(x - 2, y - 2, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, sample);
          if (gl.getError() !== gl.NO_ERROR || !sample.some((v, i) => i % 4 !== 3 && v > 20)) return false;
          checkedBody = p.id;
        }
      }
    }
    return !gl.isContextLost();
  }
  return { prepare, draw, verify, fly };
}

// On devices without WebGL, the pre-rendered view stays in place until the
// viewer moves the camera. Then cast the same rays at a lower resolution on
// the CPU, keeping the ring plane and the globe independently occluded.
function createRasterizer(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const atlas = new Map();
  function load(name) {
    if (!atlas.has(name)) {
      const img = new Image();
      img.src = media(name + (name === "rings" ? ".png" : ".jpg"));
      const map = {};
      atlas.set(name, map);
      map.ready = img.decode().then(() => {
        const temp = document.createElement("canvas");
        temp.width = 1024;
        temp.height = name === "rings" ? 1 : 512;
        const c = temp.getContext("2d", { willReadFrequently: true });
        c.drawImage(img, 0, 0, temp.width, temp.height);
        map.rgb = c.getImageData(0, 0, temp.width, temp.height).data;
      });
    }
    return atlas.get(name).ready;
  }
  function prepare(i) {
    const assets = [load(planetFiles[i])];
    if (i === 2) assets.push(load("earth_clouds"));
    if (i === 5) assets.push(load("rings"), load("saturn2"));
    return Promise.all(assets);
  }
  function draw(i, r, t, e, turn) {
    const w = canvas.width,
      h = canvas.height,
      frame = ctx.createImageData(w, h),
      out = frame.data;
    const ring = i === 5 ? atlas.get("rings").rgb : null;
    const tex = atlas.get(planetFiles[i]).rgb,
      bands = i === 5 ? atlas.get("saturn2").rgb : null;
    const clouds = i === 2 ? atlas.get("earth_clouds").rgb : null;
    const cos = Math.cos(t),
      sin = Math.sin(t),
      a = Math.sin(e),
      b = Math.cos(e);
    const s = i === 5 ? 0.921 : i === 4 ? 0.957 : 1;
    const q = 1 / (s * s) - 1,
      A = 1 + q * a * a;
    for (let py = 0, p = 0; py < h; py++) {
      const y = (h * 0.5 - py - 0.5) / r;
      for (let px = 0; px < w; px++, p += 4) {
        const x = (px + 0.5 - w * 0.5) / r;
        const u = x * cos + y * sin,
          v = y * cos - x * sin;
        const B = v * b * a * q;
        const det = B * B - A * (x * x + y * y + v * v * b * b * q - 1);
        const z = det > 0 ? (Math.sqrt(det) - B) / A : -10;
        if (det > 0) {
          const lat = (v * b + z * a) / s;
          const lon = Math.atan2(u, z * b - v * a) / (2 * Math.PI) + 0.5 - turn;
          const k =
            4 *
            ((Math.floor(lon * 1024) & 1023) +
              1024 *
                Math.min(
                  511,
                  Math.floor((0.5 - Math.asin(Math.max(-1, Math.min(1, lat))) / Math.PI) * 512),
                ));
          const lum = Math.pow(Math.max(0, (-0.84 * x + 0.49 * y + 0.425 * z) / 1.07), 0.78) * 1.12;
          const cloud = clouds ? clouds[k] / 255 : 0;
          for (let c = 0; c < 3; c++) {
            let val = tex[k + c];
            if (bands) val = (val * 0.45 + bands[k + c] * 0.55 - 196) * 1.41 + 194 - 8 * c;
            if (clouds) val = val * (1 - cloud) + cloud * 306;
            out[p + c] = val * (lum + 0.026) + 5 + c * 2;
          }
          out[p + 3] = 255;
        }
        if (ring && (-v * b) / a > z) {
          const d = Math.sqrt(u * u + (v * v) / (a * a));
          if (d > 1.16 && d < 2.38) {
            const k = Math.floor((d - 1.11) * 806) * 4;
            const alpha = Math.min(1, ring[k + 3] / 170) * Math.min(1, (d - 1.16) * 3.2);
            const intensity = (0.8 - u * 0.115 - (v / a) * 0.045) * 1.83;
            for (let c = 0; c < 3; c++) {
              let val = ring[k] * intensity * (1 - c * 0.09);
              if (det > 0) val = val * alpha + out[p + c] * (1 - alpha);
              out[p + c] = val;
            }
            if (det <= 0) out[p + 3] = 255 * alpha;
          }
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
  }
  return { prepare, draw, cpu: true };
}
