(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=[`#DBEAFE`,`#7DD3FC`,`#1677FF`],t=.5,n=.014,r=.99,i=.52,a=1.45,o=.25,s=1e3,ee=.6,c=`
attribute vec2 aPosition;
varying vec2 vUv;
uniform vec2 uBoundarySpace;
precision highp float;

void main() {
  vec2 pos = aPosition;
  vUv = pos * 0.5 + 0.5;
  pos *= 1.0 - uBoundarySpace * 2.0;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`,l=`
attribute vec2 aPosition;
varying vec2 vUv;
uniform vec2 uCenter;
uniform vec2 uCursorScale;
uniform vec2 uPx;
precision highp float;

void main() {
  vec2 pos = aPosition;
  vUv = pos * 0.5 + 0.5;
  vec2 center = clamp(uCenter, vec2(-1.0 + uCursorScale + uPx * 2.0), vec2(1.0 - uCursorScale - uPx * 2.0));
  pos = pos * uCursorScale + center;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`,u=`
precision highp float;
uniform sampler2D uVelocity;
uniform float uDt;
uniform vec2 uFboSize;
uniform vec2 uPx;
uniform float uDamping;
varying vec2 vUv;

void main() {
  vec2 ratio = max(uFboSize.x, uFboSize.y) / uFboSize;
  vec2 spotNew = vUv;
  vec2 velOld = texture2D(uVelocity, vUv).xy;
  vec2 spotOld = spotNew - velOld * uDt * ratio;
  vec2 velNew1 = texture2D(uVelocity, spotOld).xy;
  vec2 spotNew2 = spotOld + velNew1 * uDt * ratio;
  vec2 error = spotNew2 - spotNew;
  vec2 spotNew3 = spotNew - error * 0.5;
  vec2 vel2 = texture2D(uVelocity, spotNew3).xy;
  vec2 spotOld2 = spotNew3 - vel2 * uDt * ratio;
  vec2 newVel = texture2D(uVelocity, spotOld2).xy;

  vec2 nL = texture2D(uVelocity, spotOld2 - vec2(uPx.x, 0.0)).xy;
  vec2 nR = texture2D(uVelocity, spotOld2 + vec2(uPx.x, 0.0)).xy;
  vec2 nD = texture2D(uVelocity, spotOld2 - vec2(0.0, uPx.y)).xy;
  vec2 nU = texture2D(uVelocity, spotOld2 + vec2(0.0, uPx.y)).xy;
  vec2 avgN = (nL + nR + nD + nU) * 0.25;
  vec2 smoothed = mix(newVel, avgN, 0.08);

  float edgeDamp =
    smoothstep(0.0, 0.06, vUv.x) *
    smoothstep(0.0, 0.06, 1.0 - vUv.x) *
    smoothstep(0.0, 0.06, vUv.y) *
    smoothstep(0.0, 0.10, 1.0 - vUv.y);
  float finalDamp = uDamping * mix(0.88, 1.0, edgeDamp);

  gl_FragColor = vec4(smoothed * finalDamp, 0.0, 1.0);
}
`,te=`
precision highp float;
uniform vec2 uForce;
varying vec2 vUv;

void main() {
  vec2 circle = (vUv - 0.5) * 2.0;
  float d = 1.0 - min(length(circle), 1.0);
  d *= d;
  gl_FragColor = vec4(uForce * d, 0.0, 1.0);
}
`,ne=`
precision highp float;
uniform sampler2D uVelocity;
uniform float uDt;
uniform vec2 uPx;
varying vec2 vUv;

void main() {
  float x0 = texture2D(uVelocity, vUv - vec2(uPx.x, 0.0)).x;
  float x1 = texture2D(uVelocity, vUv + vec2(uPx.x, 0.0)).x;
  float y0 = texture2D(uVelocity, vUv - vec2(0.0, uPx.y)).y;
  float y1 = texture2D(uVelocity, vUv + vec2(0.0, uPx.y)).y;
  float divergence = (x1 - x0 + y1 - y0) * 0.5;
  gl_FragColor = vec4(divergence / uDt, 0.0, 0.0, 1.0);
}
`,re=`
precision highp float;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
uniform vec2 uPx;
varying vec2 vUv;

void main() {
  float p0 = texture2D(uPressure, vUv + vec2(uPx.x * 2.0, 0.0)).r;
  float p1 = texture2D(uPressure, vUv - vec2(uPx.x * 2.0, 0.0)).r;
  float p2 = texture2D(uPressure, vUv + vec2(0.0, uPx.y * 2.0)).r;
  float p3 = texture2D(uPressure, vUv - vec2(0.0, uPx.y * 2.0)).r;
  float div = texture2D(uDivergence, vUv).r;
  float newP = (p0 + p1 + p2 + p3) * 0.25 - div;
  gl_FragColor = vec4(newP, 0.0, 0.0, 1.0);
}
`,ie=`
precision highp float;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
uniform vec2 uPx;
uniform float uDt;
varying vec2 vUv;

void main() {
  float p0 = texture2D(uPressure, vUv + vec2(uPx.x, 0.0)).r;
  float p1 = texture2D(uPressure, vUv - vec2(uPx.x, 0.0)).r;
  float p2 = texture2D(uPressure, vUv + vec2(0.0, uPx.y)).r;
  float p3 = texture2D(uPressure, vUv - vec2(0.0, uPx.y)).r;
  vec2 v = texture2D(uVelocity, vUv).xy;
  vec2 gradP = vec2(p0 - p1, p2 - p3) * 0.5;
  v = v - gradP * uDt;
  gl_FragColor = vec4(v, 0.0, 1.0);
}
`,ae=`
precision highp float;
uniform sampler2D uVelocity;
uniform sampler2D uPalette;
varying vec2 vUv;

float ignDither(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec2 vel = texture2D(uVelocity, vUv).xy;
  float lenv = clamp(length(vel), 0.0, 1.0);
  vec3 c = texture2D(uPalette, vec2(lenv, 0.5)).rgb;

  float raw = smoothstep(0.04, 0.94, lenv);
  float a = raw * raw * (3.0 - 2.0 * raw) * 0.78;

  float vignette =
    smoothstep(0.0, 0.08, vUv.x) *
    smoothstep(0.0, 0.08, 1.0 - vUv.x) *
    smoothstep(0.0, 0.08, vUv.y) *
    smoothstep(0.0, 0.16, 1.0 - vUv.y);
  a *= vignette;

  float noise = (ignDither(gl_FragCoord.xy) - 0.5) / 255.0;
  a = clamp(a + noise * step(0.002, a), 0.0, 1.0);
  c = clamp(c + noise, 0.0, 1.0);

  gl_FragColor = vec4(c * a, a);
}
`;function oe(e){let t=e.replace(`#`,``),n=parseInt(t,16);return[n>>16&255,n>>8&255,n&255]}function d(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(e.deleteShader(r),null)):null}function f(e,t,n){let r=d(e,e.VERTEX_SHADER,t),i=d(e,e.FRAGMENT_SHADER,n);if(!r||!i)return r&&e.deleteShader(r),i&&e.deleteShader(i),null;let a=e.createProgram();return a?(e.attachShader(a,r),e.attachShader(a,i),e.linkProgram(a),e.deleteShader(r),e.deleteShader(i),e.getProgramParameter(a,e.LINK_STATUS)?a:(e.deleteProgram(a),null)):(e.deleteShader(r),e.deleteShader(i),null)}function p(e,t,n,r,i){let a=e.createTexture(),o=e.createFramebuffer();if(!a||!o)return a&&e.deleteTexture(a),o&&e.deleteFramebuffer(o),null;e.bindTexture(e.TEXTURE_2D,a),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,r.internalFormat,t,n,0,r.format,r.type,null),e.bindFramebuffer(e.FRAMEBUFFER,o),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,a,0);let s=e.checkFramebufferStatus(e.FRAMEBUFFER);return e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindTexture(e.TEXTURE_2D,null),s===e.FRAMEBUFFER_COMPLETE?{fbo:o,texture:a}:(e.deleteFramebuffer(o),e.deleteTexture(a),null)}function se(e,t){let n=[];if(t){let t=e;t.getExtension(`EXT_color_buffer_float`),t.getExtension(`EXT_color_buffer_half_float`),t.getExtension(`OES_texture_float_linear`),n.push({internalFormat:t.RGBA16F,format:t.RGBA,type:t.HALF_FLOAT},{internalFormat:t.RGBA32F,format:t.RGBA,type:t.FLOAT})}else{let t=e.getExtension(`OES_texture_half_float`);e.getExtension(`OES_texture_half_float_linear`),e.getExtension(`EXT_color_buffer_half_float`);let r=e.getExtension(`OES_texture_float`);e.getExtension(`OES_texture_float_linear`),e.getExtension(`WEBGL_color_buffer_float`),t&&n.push({internalFormat:e.RGBA,format:e.RGBA,type:t.HALF_FLOAT_OES}),r&&n.push({internalFormat:e.RGBA,format:e.RGBA,type:e.FLOAT})}n.push({internalFormat:e.RGBA,format:e.RGBA,type:e.UNSIGNED_BYTE});for(let t of n){let n=p(e,4,4,t,e.NEAREST);if(n)return e.deleteFramebuffer(n.fbo),e.deleteTexture(n.texture),t}return null}function ce(e,t){return{rx:Math.max(1,e)>=768?.62:.7,ry:Math.min(.68,Math.max(.48,380/Math.max(1,t)))}}function le(e,t,n){let{rx:r,ry:i}=ce(t,n),a=1+.14*Math.sin(e*2.3);return{x:Math.max(-.84,Math.min(.84,Math.cos(e)*r*a)),y:Math.max(-.78,Math.min(.72,Math.sin(e)*i*a))}}function ue(d,ue,m,de){let h={alpha:!0,depth:!1,stencil:!1,antialias:!1,premultipliedAlpha:!0,preserveDrawingBuffer:!1},g=null,fe=!1;try{let e=d.getContext(`webgl2`,h);e?(g=e,fe=!0):g=d.getContext(`webgl`,h)||(typeof HTMLCanvasElement<`u`&&d instanceof HTMLCanvasElement?d.getContext(`experimental-webgl`,h):null)}catch{g=null}if(!g)return null;let _=se(g,fe);if(!_)return null;let v=f(g,c,u),y=f(g,l,te),b=f(g,c,ne),x=f(g,c,re),S=f(g,c,ie),C=f(g,c,ae);if(!v||!y||!b||!x||!S||!C)return[v,y,b,x,S,C].forEach(e=>{e&&g?.deleteProgram(e)}),null;let w=g.createBuffer();if(!w)return null;g.bindBuffer(g.ARRAY_BUFFER,w),g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),g.STATIC_DRAW);let T=g.createTexture();if(!T)return g.deleteBuffer(w),null;let E=new Uint8Array(e.length*4);e.forEach((e,t)=>{let[n,r,i]=oe(e);E[t*4]=n,E[t*4+1]=r,E[t*4+2]=i,E[t*4+3]=255}),g.bindTexture(g.TEXTURE_2D,T),g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR),g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR),g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE),g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE),g.texImage2D(g.TEXTURE_2D,0,g.RGBA,e.length,1,0,g.RGBA,g.UNSIGNED_BYTE,E),g.bindTexture(g.TEXTURE_2D,null);let D=e=>{let t=g.getAttribLocation(e,`aPosition`);t>=0&&(g.bindBuffer(g.ARRAY_BUFFER,w),g.enableVertexAttribArray(t),g.vertexAttribPointer(t,2,g.FLOAT,!1,0,0))},O={uVelocity:g.getUniformLocation(v,`uVelocity`),uDt:g.getUniformLocation(v,`uDt`),uFboSize:g.getUniformLocation(v,`uFboSize`),uPx:g.getUniformLocation(v,`uPx`),uDamping:g.getUniformLocation(v,`uDamping`)},k={uCenter:g.getUniformLocation(y,`uCenter`),uCursorScale:g.getUniformLocation(y,`uCursorScale`),uPx:g.getUniformLocation(y,`uPx`),uForce:g.getUniformLocation(y,`uForce`)},A={uBoundarySpace:g.getUniformLocation(b,`uBoundarySpace`),uVelocity:g.getUniformLocation(b,`uVelocity`),uDt:g.getUniformLocation(b,`uDt`),uPx:g.getUniformLocation(b,`uPx`)},j={uBoundarySpace:g.getUniformLocation(x,`uBoundarySpace`),uPressure:g.getUniformLocation(x,`uPressure`),uDivergence:g.getUniformLocation(x,`uDivergence`),uPx:g.getUniformLocation(x,`uPx`)},M={uBoundarySpace:g.getUniformLocation(S,`uBoundarySpace`),uPressure:g.getUniformLocation(S,`uPressure`),uVelocity:g.getUniformLocation(S,`uVelocity`),uPx:g.getUniformLocation(S,`uPx`),uDt:g.getUniformLocation(S,`uDt`)},N={uBoundarySpace:g.getUniformLocation(C,`uBoundarySpace`),uVelocity:g.getUniformLocation(C,`uVelocity`),uPalette:g.getUniformLocation(C,`uPalette`)},P=256,F=256,I=Math.max(1,ue),L=Math.max(1,m),R=null,z=null,B=null,V=null,H=null,U=()=>{[R,z,B,V,H].forEach(e=>{e&&g&&(g.deleteFramebuffer(e.fbo),g.deleteTexture(e.texture))}),R=z=B=V=H=null},W=(e,n,r)=>{if(!g)return;let i=Math.max(1,Math.round(e)),a=Math.max(1,Math.round(n));I=i,L=a;let o=Math.min(r||1,2);d.width=Math.max(1,Math.round(i*o)),d.height=Math.max(1,Math.round(a*o)),P=Math.max(64,Math.min(1024,Math.round(i*t))),F=Math.max(64,Math.min(1024,Math.round(a*t))),U();let s=g.LINEAR;R=p(g,P,F,_,s),z=p(g,P,F,_,s),B=p(g,P,F,_,s),V=p(g,P,F,_,s),H=p(g,P,F,_,s)};W(ue,m,de);let G=2.35,K=le(G,I,L),q={x:K.x,y:K.y},J={x:K.x,y:K.y},Y={x:0,y:0},X={x:0,y:0},pe=!1,me=!1,Z=!1,he=0,ge=performance.now()-s,_e=!1,ve=0,ye=performance.now(),Q={x:K.x,y:K.y},$=0,be=!1,xe=e=>{if(be||!g)return;if(!R||!z||!B||!V||!H){$=globalThis.requestAnimationFrame(xe);return}let t=e-ge;if(!Z&&t>1e3){if(!_e){_e=!0,Q.x=q.x,Q.y=q.y,ye=e,ve=e;let{rx:t,ry:n}=ce(I,L);Math.hypot(q.x,q.y)>.05&&(G=Math.atan2(q.y/n,q.x/t))}let t=Math.min(.1,Math.max(.001,(e-ye)/1e3));ye=e,G+=t*i;let n=le(G,I,L),r=1-Math.exp(-3.6*t);Q.x+=(n.x-Q.x)*r,Q.y+=(n.y-Q.y)*r;let o=Math.min(1,(e-ve)/(ee*1e3)),s=o*o*(3-2*o);q.x=Q.x,q.y=Q.y,Y.x=(q.x-J.x)*a*s,Y.y=(q.y-J.y)*a*s,J.x=q.x,J.y=q.y}else if(Z){let t=Math.min(1,(e-he)/(o*1e3)),n=t*t*(3-2*t),r=X.x+(q.x-X.x)*n,i=X.y+(q.y-X.y)*n;Y.x=r-J.x,Y.y=i-J.y,J.x=r,J.y=i,t>=1&&(Z=!1)}else pe?(Y.x=q.x-J.x,Y.y=q.y-J.y,J.x=q.x,J.y=q.y):(Y.x=0,Y.y=0);Y.x=Math.max(-.25,Math.min(.25,Y.x)),Y.y=Math.max(-.25,Math.min(.25,Y.y));let s=1/P,c=1/F;g.disable(g.DEPTH_TEST),g.viewport(0,0,P,F),g.disable(g.BLEND),g.useProgram(v),D(v),g.activeTexture(g.TEXTURE0),g.bindTexture(g.TEXTURE_2D,R.texture),g.uniform1i(O.uVelocity,0),g.uniform1f(O.uDt,n),g.uniform2f(O.uFboSize,P,F),g.uniform2f(O.uPx,s,c),g.uniform1f(O.uDamping,r),g.bindFramebuffer(g.FRAMEBUFFER,z.fbo),g.drawArrays(g.TRIANGLES,0,6),(Math.abs(Y.x)>1e-5||Math.abs(Y.y)>1e-5)&&(g.enable(g.BLEND),g.blendFunc(g.ONE,g.ONE),g.useProgram(y),D(y),g.uniform2f(k.uCenter,q.x,q.y),g.uniform2f(k.uCursorScale,92*s,92*c),g.uniform2f(k.uPx,s,c),g.uniform2f(k.uForce,Y.x*14,Y.y*14),g.bindFramebuffer(g.FRAMEBUFFER,z.fbo),g.drawArrays(g.TRIANGLES,0,6),g.disable(g.BLEND)),g.useProgram(b),D(b),g.activeTexture(g.TEXTURE0),g.bindTexture(g.TEXTURE_2D,z.texture),g.uniform1i(A.uVelocity,0),g.uniform2f(A.uBoundarySpace,s,c),g.uniform1f(A.uDt,n),g.uniform2f(A.uPx,s,c),g.bindFramebuffer(g.FRAMEBUFFER,B.fbo),g.drawArrays(g.TRIANGLES,0,6),g.useProgram(x),D(x),g.uniform2f(j.uBoundarySpace,s,c),g.uniform2f(j.uPx,s,c),g.activeTexture(g.TEXTURE1),g.bindTexture(g.TEXTURE_2D,B.texture),g.uniform1i(j.uDivergence,1);let l=V,u=H;for(let e=0;e<28;e+=1){g.activeTexture(g.TEXTURE0),g.bindTexture(g.TEXTURE_2D,l.texture),g.uniform1i(j.uPressure,0),g.bindFramebuffer(g.FRAMEBUFFER,u.fbo),g.drawArrays(g.TRIANGLES,0,6);let e=l;l=u,u=e}V=l,H=u,g.useProgram(S),D(S),g.activeTexture(g.TEXTURE0),g.bindTexture(g.TEXTURE_2D,V.texture),g.uniform1i(M.uPressure,0),g.activeTexture(g.TEXTURE1),g.bindTexture(g.TEXTURE_2D,z.texture),g.uniform1i(M.uVelocity,1),g.uniform2f(M.uBoundarySpace,s,c),g.uniform2f(M.uPx,s,c),g.uniform1f(M.uDt,n),g.bindFramebuffer(g.FRAMEBUFFER,R.fbo),g.drawArrays(g.TRIANGLES,0,6),g.viewport(0,0,d.width,d.height),g.bindFramebuffer(g.FRAMEBUFFER,null),g.clearColor(0,0,0,0),g.clear(g.COLOR_BUFFER_BIT),g.useProgram(C),D(C),g.activeTexture(g.TEXTURE0),g.bindTexture(g.TEXTURE_2D,R.texture),g.uniform1i(N.uVelocity,0),g.activeTexture(g.TEXTURE1),g.bindTexture(g.TEXTURE_2D,T),g.uniform1i(N.uPalette,1),g.uniform2f(N.uBoundarySpace,0,0),g.drawArrays(g.TRIANGLES,0,6),$=globalThis.requestAnimationFrame(xe)},Se=()=>{$||be||(ye=performance.now(),$=globalThis.requestAnimationFrame(xe))},Ce=()=>{$&&(globalThis.cancelAnimationFrame($),$=0)};return Se(),{resize:W,pointerMove:(e,t)=>{ge=performance.now(),_e&&(_e=!1,me||(X.x=Q.x,X.y=Q.y,he=performance.now(),Z=!0)),pe=!0,me?(q.x=e,q.y=t):(q.x=e,q.y=t,J.x=e,J.y=t,me=!0)},setPaused:e=>{e?Ce():Se()},clearCanvas:()=>{Ce(),g&&(g.bindFramebuffer(g.FRAMEBUFFER,null),g.clearColor(0,0,0,0),g.clear(g.COLOR_BUFFER_BIT))},dispose:()=>{be=!0,Ce(),U(),g&&(g.deleteTexture(T),g.deleteBuffer(w),g.deleteProgram(v),g.deleteProgram(y),g.deleteProgram(b),g.deleteProgram(x),g.deleteProgram(S),g.deleteProgram(C))}}}function m(e){let t=e.getBoundingClientRect();return{cssW:Math.max(1,Math.round(t.width||window.innerWidth)),cssH:Math.max(1,Math.round(t.height||window.innerHeight)),dpr:Math.min(window.devicePixelRatio||1,2)}}function de(e){let t=e.parentElement;if(!t)return()=>void 0;let n=window.matchMedia?.(`(prefers-reduced-motion: reduce)`),r=null,i=null,a=0,o=!1,s=t.getBoundingClientRect(),ee=()=>{e.classList.add(`is-ready`)},c=()=>{o=!1,e.classList.remove(`is-ready`),a&&(cancelAnimationFrame(a),a=0),r&&(r.postMessage({type:`dispose`}),r.terminate(),r=null),i&&(i.dispose(),i=null)},l=()=>{if(o||n?.matches)return;s=t.getBoundingClientRect();let a=m(t);if(typeof OffscreenCanvas<`u`&&typeof Worker<`u`&&typeof e.transferControlToOffscreen==`function`)try{let t=e.transferControlToOffscreen(),n=new Worker(new URL(`/assets/liquidEther.worker-klbmj1nJ.js`,``+import.meta.url),{type:`module`});n.onmessage=t=>{t.data?.type===`init-failed`&&(n.terminate(),r=null,e.classList.remove(`is-ready`))},n.postMessage({type:`init`,canvas:t,width:a.cssW,height:a.cssH,dpr:a.dpr},[t]),r=n,o=!0,ee();return}catch{r?.terminate(),r=null}i=ue(e,a.cssW,a.cssH,a.dpr),i&&(o=!0,ee())},u=e=>{if(!o)return;let t=s;if(t.width<=0||t.height<=0)return;let n=(e.clientX-t.left)/t.width*2-1,a=-((e.clientY-t.top)/t.height*2-1);r?r.postMessage({type:`pointer`,nx:n,ny:a}):i?.pointerMove(n,a)},te=()=>{o&&!a&&(a=requestAnimationFrame(()=>{a=0,s=t.getBoundingClientRect();let e=m(t);r?r.postMessage({type:`resize`,width:e.cssW,height:e.cssH,dpr:e.dpr}):i?.resize(e.cssW,e.cssH,e.dpr)}))},ne=()=>{if(!o)return;let e=document.hidden;r?r.postMessage({type:`paused`,paused:e}):i?.setPaused(e)},re=e=>{e.matches?c():l()};return l(),window.addEventListener(`pointermove`,u,{passive:!0}),window.addEventListener(`resize`,te,{passive:!0}),document.addEventListener(`visibilitychange`,ne),n?.addEventListener(`change`,re),()=>{window.removeEventListener(`pointermove`,u),window.removeEventListener(`resize`,te),document.removeEventListener(`visibilitychange`,ne),n?.removeEventListener(`change`,re),c()}}var h=`tuceone_site_lang`,g={"zh-CN":{brand:`图册One`,brandAria:`图册One 首页`,homeTitle:`图册One`,homeHeading:`图册One`,homeSubtitle:`全新上线，体验极致流畅`,homeCta:`开始使用`,homeDownloadPc:`下载桌面端`,pcTitle:`图册One 桌面端`,pcHeading:`图册One 桌面端`,pcSubtitle:`Windows / Mac 桌面端，开箱即用`,pcCta:`下载 Windows 版`,pcPlatform:`Windows 10/11`,macCta:`下载 Mac 版`,macPlatform:`macOS (M / A 芯片)`,macPendingMeta:`macOS (M / A 芯片) · 即将上线`,macModalTitle:`Mac 芯片支持说明`,macModalDesc:`当前 Mac 版本仅支持 Apple M 系列和 A 系列芯片的 Mac，不支持 Intel（i 芯片）系列 Mac。`,macModalSub:`请确认您的设备为 M 或 A 系列芯片后再继续下载。`,macModalPending:`当前 Mac arm64 安装包正在构建发布中，发布后将自动显示最新版本并开放下载。`,macModalCancel:`取消`,macModalConfirm:`已知晓，继续下载`,copyright:`© 2026 图册One`,langAria:`切换语言`},"en-US":{brand:`TuceOne`,brandAria:`TuceOne Home`,homeTitle:`TuceOne`,homeHeading:`TuceOne`,homeSubtitle:`All-new release. Effortlessly smooth.`,homeCta:`Get Started`,homeDownloadPc:`Download Desktop`,pcTitle:`TuceOne Desktop`,pcHeading:`TuceOne Desktop`,pcSubtitle:`Desktop for Windows & Mac, ready out of the box`,pcCta:`Download for Windows`,pcPlatform:`Windows 10/11`,macCta:`Download for Mac`,macPlatform:`macOS (M / A Silicon)`,macPendingMeta:`macOS (M / A Silicon) · Coming Soon`,macModalTitle:`Apple Silicon Compatibility`,macModalDesc:`This Mac build only supports Apple M-series and A-series chips. Intel-based Macs are not supported.`,macModalSub:`Please confirm your Mac uses an M-series or A-series chip before downloading.`,macModalPending:`The Mac arm64 build is being prepared and will become available here automatically once published.`,macModalCancel:`Cancel`,macModalConfirm:`Continue Download`,copyright:`© 2026 TuceOne`,langAria:`Switch language`}};function fe(){try{let e=window.localStorage.getItem(h);if(e===`zh-CN`||e===`en-US`)return e}catch{}return(navigator.language||``).toLowerCase().startsWith(`zh`)?`zh-CN`:`en-US`}function _(e){try{window.localStorage.setItem(h,e)}catch{}}function v(e){return g[e]}function y(e,t){let n=g[t];document.documentElement.lang=t,document.title=e===`pc`?n.pcTitle:n.homeTitle;let r=document.querySelectorAll(`[data-i18n]`);for(let e of r){let t=e.dataset.i18n;t&&t in n&&(e.textContent=n[t])}let i=document.querySelector(`.brand`);i&&i.setAttribute(`aria-label`,n.brandAria);let a=document.querySelector(`.lang-switch`);a&&a.setAttribute(`aria-label`,n.langAria);let o=document.querySelectorAll(`.lang-btn[data-lang]`);for(let e of o){let n=e.dataset.lang===t;e.classList.toggle(`is-active`,n),e.setAttribute(`aria-pressed`,String(n))}}var b={version:`1.1.4`,sizeBytes:9216512,url:`https://web.tuceone.com/pc-updates/TuceOne-v1.1.4.exe`},x={version:`1.1.4`,sizeBytes:5214503,url:`https://web.tuceone.com/pc-updates/TuceOne-v1.1.4-mac-arm64.dmg`},S=`https://web.tuceone.com/pc-updates/latest.json`,C=`https://web.tuceone.com/pc-updates/latest-mac-arm64.json`,w=`https://web.tuceone.com/pc-updates/`,T=`tuceone_pc_release_cache_v1`,E=`tuceone_mac_arm64_release_cache_v1`,D=document.getElementById(`ether-canvas`);D instanceof HTMLCanvasElement&&de(D);var O=window.matchMedia?.(`(hover: hover)`).matches,k=window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches,A=document.querySelectorAll(`.cta-button`);if(O&&!k)for(let e of A)e.addEventListener(`pointermove`,t=>{let n=e.getBoundingClientRect(),r=((t.clientX-n.left)/n.width-.5)*6,i=((t.clientY-n.top)/n.height-.5)*4;e.style.setProperty(`--cta-mx`,`${r.toFixed(2)}px`),e.style.setProperty(`--cta-my`,`${i.toFixed(2)}px`)}),e.addEventListener(`pointerleave`,()=>{e.style.setProperty(`--cta-mx`,`0px`),e.style.setProperty(`--cta-my`,`0px`)});var j=document.body.dataset.page===`pc`?`pc`:`home`,M=fe(),N={...b},P=x?{...x}:null;function F(e,t){if(!e||typeof e!=`object`)return null;let n=e,r=n.version,i=n.url,a=typeof n.size==`number`?n.size:n.sizeBytes;return typeof r!=`string`||!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(r)||typeof i!=`string`||!i.startsWith(w)||!t.some(e=>i.endsWith(e))||typeof a!=`number`||!Number.isFinite(a)||a<=0?null:{version:r,sizeBytes:a,url:i}}function I(e,t){let n=e=>{let[t]=e.split(/[-+]/),n=t.split(`.`).map(e=>Number.parseInt(e,10)||0);return[n[0]??0,n[1]??0,n[2]??0]},r=n(e),i=n(t);for(let e=0;e<3;e+=1)if(r[e]!==i[e])return r[e]-i[e];return 0}function L(e,t){try{let n=window.localStorage.getItem(e);return n?F(JSON.parse(n),t):null}catch{return null}}function R(e,t){try{window.localStorage.setItem(e,JSON.stringify(t))}catch{}}function z(e){return`${(e/1048576).toFixed(1)} MB`}function B(e){let t=document.getElementById(`pc-meta`);t&&(t.textContent=`${v(e).pcPlatform} · v${N.version} · ${z(N.sizeBytes)}`)}function V(e){let t=document.getElementById(`mac-meta`);if(!t)return;let n=v(e);t.textContent=P?`${n.macPlatform} · v${P.version} · ${z(P.sizeBytes)}`:n.macPendingMeta}function H(e){let t=v(e),n=document.getElementById(`mac-modal-sub`),r=document.getElementById(`mac-modal-version`),i=document.getElementById(`mac-modal-confirm`);n&&(n.textContent=P?t.macModalSub:t.macModalPending),r&&(P?(r.textContent=`${t.macPlatform} · v${P.version} · ${z(P.sizeBytes)}`,r.hidden=!1):(r.textContent=``,r.hidden=!0)),i instanceof HTMLButtonElement&&(i.hidden=!P,i.disabled=!P)}function U(e){N=e;let t=document.getElementById(`pc-download-btn`);if(t instanceof HTMLAnchorElement){t.href=e.url;let n=e.url.slice(e.url.lastIndexOf(`/`)+1);n&&t.setAttribute(`download`,n)}B(M)}function W(e){P=e;let t=document.getElementById(`mac-download-btn`);if(t instanceof HTMLAnchorElement){t.href=e.url;let n=e.url.slice(e.url.lastIndexOf(`/`)+1);n&&t.setAttribute(`download`,n)}V(M),H(M)}function G(e){M=e,y(j,e),j===`pc`&&(B(e),V(e),H(e))}G(M);var K=document.querySelectorAll(`.lang-btn[data-lang]`);for(let e of K)e.addEventListener(`click`,()=>{let t=e.dataset.lang;(t===`zh-CN`||t===`en-US`)&&t!==M&&(_(t),G(t))});async function q(e,t,n,r){let i=new AbortController,a=window.setTimeout(()=>i.abort(),5e3);try{let a=await fetch(e,{cache:`no-store`,signal:i.signal});if(!a.ok)return;let o=F(await a.json(),t);if(!o)return;r(o),R(n,o)}catch{}finally{window.clearTimeout(a)}}function J(e){let t=document.createElement(`a`);t.href=e.url;let n=e.url.slice(e.url.lastIndexOf(`/`)+1);n&&(t.download=n),t.style.display=`none`,document.body.appendChild(t),t.click(),t.remove()}function Y(){let e=document.getElementById(`mac-download-btn`),t=document.getElementById(`mac-notice-modal`),n=document.getElementById(`mac-modal-cancel`),r=document.getElementById(`mac-modal-confirm`);if(!(e instanceof HTMLAnchorElement)||!(t instanceof HTMLElement))return;let i=()=>{t.hidden=!0},a=()=>{H(M),t.hidden=!1};e.addEventListener(`click`,e=>{e.preventDefault(),a()}),n?.addEventListener(`click`,i),r?.addEventListener(`click`,()=>{let e=P;i(),e&&J(e)}),t.addEventListener(`click`,e=>{e.target===t&&i()}),window.addEventListener(`keydown`,e=>{e.key===`Escape`&&!t.hidden&&i()})}if(j===`pc`){let e=L(T,[`.exe`]);e&&I(e.version,b.version)>0&&U(e);let t=L(E,[`.dmg`,`.zip`]);t&&(!x||I(t.version,x.version)>0)&&W(t),Y(),q(S,[`.exe`],T,U),q(C,[`.dmg`,`.zip`],E,W)}