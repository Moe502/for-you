// Small WebGL2 renderer. Units are art pixels ("cells"), origin in the middle of the screen, y down, z towards the viewer.
const PRE = '#version 300 es\nprecision highp float;';
export const M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  t: (x, y, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], s: k => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1],
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }, ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }, rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  of: (...m) => m.reduce(M.mul),
};
export function renderer(cv) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, PRE + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } ['a', 'b', 'c', 'd', 'e'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const BG = prog('in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0.,1.);}', `in vec2 v;out vec4 o;uniform vec2 W;uniform float T,G;uniform vec2 C;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=vec2(v.x-.5,.5-v.y)*W;vec2 q=(p-C)/vec2(105.,128.);float r=length(q);
 float g=exp(-r*r*1.5);float top=v.y;
 float k=p.x*.8-p.y*.42;float ray=pow(.5+.5*sin(k*.038+T*.06),3.)*.6+pow(.5+.5*sin(k*.083-T*.045+1.7),4.)*.4;ray*=smoothstep(-.1,1.1,top)*exp(-abs(p.x)*.006);
 vec3 c=vec3(.016,.008,.008)+vec3(.125,.050,.034)*g*(.72+.9*G)+vec3(.115,.058,.038)*ray*.75;
 c*=1.-.35*smoothstep(.6,1.5,length(vec2(v.x-.5,v.y-.5))*1.6);o=vec4(c+(h(gl_FragCoord.xy+fract(T))-.5)/160.,1.);}`);
  // sprites: crisp art pixels with one-pixel anti-aliased edges, so slow movement is perfectly smooth
  const SP = prog('in vec2 a;out vec2 v,q;uniform mat4 P;uniform vec4 R,U;void main(){v=U.xy+a*U.zw;q=a;gl_Position=P*vec4(R.xy+a*R.zw,0.,1.);}', `in vec2 v,q;out vec4 o;uniform sampler2D X;uniform vec4 U,K;uniform vec2 S,F;uniform float A,B;
void main(){vec2 f=floor(v+.5),d=clamp((v-f)/max(fwidth(v),1e-5),-.5,.5),t=f+d;if(B>.5)t=v;vec2 lo=min(U.xy,U.xy+U.zw)+.5,hi=max(U.xy,U.xy+U.zw)-.5;vec4 c=texture(X,clamp(t,lo,hi)/S);
 vec2 e=min(q,1.-q);float m=1.;if(F.x>0.)m*=smoothstep(0.,F.x,e.x);if(F.y>0.)m*=smoothstep(0.,F.y,e.y);o=vec4(c.rgb*K.rgb,c.a*K.a)*A*m;}`);
  // letter -> bouquet: one point per art pixel, animated entirely on the GPU
  const PT = prog(`in vec2 a,b;in vec4 c,d,e;out vec4 k;uniform vec2 W,C;uniform float T,Z,Q;
void main(){float u=clamp((T-e.x)/e.z,0.,1.),s=e.y,m=e.w;vec2 p;float al=1.,sz=1.;vec3 col=c.rgb;
 if(m<.5){float x=1.-pow(1.-u,2.);vec2 r=a-C;float g=x*(.35+1.9*s*s+.3*sin(s*40.));p=C+mat2(cos(g),sin(g),-sin(g),cos(g))*r*(1.+x*(.10+.85*s))+vec2(0.,-34.*u*u*(.3+s));al=1.-smoothstep(.25,.95,u);sz=1.-.45*u;col=mix(col,vec3(1.,.80,.55),.5*u);}
 else{float x=u*u*u*(u*(u*6.-15.)+10.),h=sin(3.14159*x);vec2 q=mix(a,b,x),r=q-C;float g=h*(1.15+.75*s);p=C+mat2(cos(g),sin(g),-sin(g),cos(g))*r*(1.+h*(.12+.55*s));col=mix(c.rgb,d.rgb,smoothstep(.45,.95,x))*(1.+.35*h);sz=mix(1.,Q,x);if(m>1.5&&T<e.x)al=0.;}
 k=vec4(col,1.)*al;gl_Position=vec4(p.x*2./W.x,-p.y*2./W.y,0.,1.);gl_PointSize=max(1.,Z*sz);}`, 'in vec4 k;out vec4 o;void main(){if(k.a<.01)discard;o=k;}');
  const DT = prog(`in vec4 a,b;in float c;out vec4 k;flat out float s;uniform vec2 W;uniform float Z;void main(){k=vec4(b.rgb*b.a,b.a);s=c;gl_Position=vec4(a.x*2./W.x,-a.y*2./W.y,0.,1.);gl_PointSize=max(1.,a.z*Z);}`,
    'in vec4 k;flat in float s;out vec4 o;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;if(s<.5){o=k;return;}float g;if(s<1.5){vec2 c=floor(gl_PointCoord*5.)-2.;float n=abs(c.x)+abs(c.y);g=n<.5?1.:(min(abs(c.x),abs(c.y))<.5&&n<1.5?.55:(n<2.5&&min(abs(c.x),abs(c.y))>.5?.10:0.));}else{float r=length(p);g=exp(-r*r*5.)*smoothstep(1.,.6,r);}o=k*g;}');
  // 3D pixel blocks: one box per art pixel
  const VX = prog(`in vec4 a;in vec4 b;in vec3 c;uniform mat4 P,V;uniform float Y,G;out vec3 k;void main(){vec3 p=vec3((b.xy+a.xy)*G,(b.z-(1.-a.z)*b.w)*Y*G);vec4 w=V*vec4(p,1.);vec4 q=P*w;q.z=-w.z/260.*q.w;gl_Position=q;float l=a.w<.5?1.:a.w<1.5?.50:a.w<2.5?.66:a.w<3.5?1.22:.38;k=c*l;}`, 'in vec3 k;out vec4 o;void main(){o=vec4(k,1.);}');
  let vox = null; const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const dots = gl.createVertexArray(), db = gl.createBuffer(), cap = 2600, D = new Float32Array(cap * 9); let dn = 0; gl.bindVertexArray(dots); gl.bindBuffer(gl.ARRAY_BUFFER, db); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); [[0, 4, 0], [1, 4, 16], [2, 1, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); });
  let parts = null, W = 1, H = 1, Z = 1, P = M.id(), cur = null, scroll = 0; const white = [1, 1, 1, 1], PD = 430;
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const use = p => { if (cur !== p) { gl.useProgram(p.p); cur = p; } return p.u; };
  return {
    gl, size(w, h, z) { W = w; H = h; Z = z; gl.viewport(0, 0, cv.width, cv.height); P = [2 / W, 0, 0, 0, 0, -2 / H, 0, 0, 0, 0, 0, -1 / PD, 0, 0, 0, 1]; },
    texture(src) { const t = gl.createTexture(), w = src.w || src.width, h = src.h || src.height; gl.bindTexture(gl.TEXTURE_2D, t); if (src.d) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(src.d.buffer)); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return { t, w, h }; },
    free(x) { x && gl.deleteTexture(x.t); },
    bg(t, glow, cx, cy) { const u = use(BG); gl.disable(gl.BLEND); gl.bindVertexArray(quad); gl.uniform2f(u.W, W, H); gl.uniform1f(u.T, t); gl.uniform1f(u.G, glow); gl.uniform2f(u.C, cx, cy); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND); },
    // draw part of a texture as a quad at (x,y,w,h) inside the space given by matrix m
    sprite(x, m, r, o = {}) { const a = o.a ?? 1; if (a <= .003) return; const u = use(SP), uv = o.uv || [0, 0, x.w, x.h], k = o.k || white, f = o.fade; gl.bindVertexArray(quad); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniformMatrix4fv(u.P, false, M.mul(P, m)); gl.uniform4f(u.R, ...r); gl.uniform4f(u.U, ...uv); gl.uniform2f(u.S, x.w, x.h); gl.uniform4f(u.K, k[0], k[1], k[2], o.add ? 0 : 1); gl.uniform1f(u.A, a); gl.uniform1f(u.B, o.soft ? 1 : 0); gl.uniform2f(u.F, f ? f[0] : 0, f ? f[1] : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
    particles(list) { // Float32Array of 16: p0 p1 c0 c1 (delay seed dur mode)
      if (parts) { gl.deleteBuffer(parts.b); gl.deleteVertexArray(parts.v); parts = null; } if (!list) return; const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, list, gl.STATIC_DRAW); [[0, 2, 0], [1, 2, 8], [2, 4, 16], [3, 4, 32], [4, 4, 48]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 64, o); }); parts = { v, b, n: list.length / 16 }; },
    swarm(t, cx, cy, q) { if (!parts) return; const u = use(PT); gl.bindVertexArray(parts.v); gl.uniform2f(u.W, W, H); gl.uniform2f(u.C, cx, cy); gl.uniform1f(u.T, t); gl.uniform1f(u.Z, Z); gl.uniform1f(u.Q, q); gl.drawArrays(gl.POINTS, 0, parts.n); },
    blocks(list) { const f = [], q = (n, A, B, C, D) => { for (const v of [A, B, C, A, C, D]) f.push(...v, n); }; q(0, [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]); q(1, [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]); q(2, [1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]); q(3, [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]); q(4, [0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]);
      const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, list, gl.STATIC_DRAW); [[1, 4, 0], [2, 3, 16]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); gl.vertexAttribDivisor(i, 1); }); vox = { v, n: list.length / 7 }; },
    solid(m, scale, depth) { if (!vox) return; const u = use(VX); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(vox.v); gl.uniformMatrix4fv(u.P, false, P); gl.uniformMatrix4fv(u.V, false, m); gl.uniform1f(u.G, scale); gl.uniform1f(u.Y, depth); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, vox.n); gl.disable(gl.DEPTH_TEST); },
    dot(x, y, s, r, g, b, a, shape = 0) { if (dn >= cap || a <= .004) return; D.set([x, y, s, 0, r / 255, g / 255, b / 255, a, shape], dn++ * 9); },
    flush(add) { if (!dn) return; const u = use(DT); gl.bindVertexArray(dots); gl.bindBuffer(gl.ARRAY_BUFFER, db); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, dn * 9); gl.uniform2f(u.W, W, H); gl.uniform1f(u.Z, Z); if (add) gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, dn); if (add) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); dn = 0; },
  };
}
