export function initEffects() {
(function(){
'use strict';

if (!window.fxSettings) {
    window.fxSettings = { 
        dust: true, 
        rays: true,
        dustAmount: 100 // THÊM DÒNG NÀY (Mặc định 100%)
    };
}

/* ==================== CẤU HÌNH & TỐI ƯU MOBILE ==================== */
var isMobile = window.matchMedia("(max-width: 768px)").matches;
var DPR = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2); 
var EPS = 0.0001;
var DEG = Math.PI / 180;
var MAX_RAYS = 6, MIN_RAYS = 2;

var cvB = document.getElementById('dust-b');
var cxB = cvB.getContext('2d');
var cvT = document.getElementById('dust-t');
var cxT = cvT.getContext('2d');
var rayCvB = document.getElementById('ray-b');
var rayCxB = rayCvB.getContext('2d');
var rayCvT = document.getElementById('ray-t');
var rayCxT = rayCvT.getContext('2d');

var raysB = [], raysT = [];
var raysBCache = [], raysTCache = [];
var dustB = [], dustT = [];
var spkB = [], spkT = [];
var gTime = 0, lastT = performance.now();
var W, H;
var windTemp = { x: 0, y: 0 };

/* ==================== CANVAS SETUP ==================== */
function sizeCanvas(cv, cx){
    cv.width = W * DPR; cv.height = H * DPR;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

function initSize() {
    W = window.innerWidth; H = window.innerHeight;
    sizeCanvas(cvB, cxB); sizeCanvas(cvT, cxT);
    sizeCanvas(rayCvB, rayCxB); sizeCanvas(rayCvT, rayCxT);
}
initSize();
window.addEventListener('resize', initSize);

/* ==================== PRE-RENDER TEXTURES ==================== */
function mkStripTx(w, fade, r, g, b){
    fade = Math.min(fade, 0.49); w = Math.max(1, Math.ceil(w));
    var c = document.createElement('canvas'); c.width = w; c.height = 2;
    var cx = c.getContext('2d');
    var gr = cx.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba('+r+','+g+','+b+',0)');
    gr.addColorStop(fade, 'rgba('+r+','+g+','+b+',1)');
    gr.addColorStop(1-fade, 'rgba('+r+','+g+','+b+',1)');
    gr.addColorStop(1, 'rgba('+r+','+g+','+b+',0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, w, 2);
    return c;
}
var RY_R=255, RY_G=226, RY_B=153;
var stripTx = [
    mkStripTx(100, 0.15, RY_R, RY_G, RY_B),
    mkStripTx(100, 0.27, RY_R, RY_G, RY_B),
    mkStripTx(100, 0.42, RY_R, RY_G, RY_B)
];

function mkDustTexture(size, r, g, b) {
    var c = document.createElement('canvas'); c.width = c.height = size * 2;
    var cx = c.getContext('2d');
    var gr = cx.createRadialGradient(size, size, 0, size, size, size);
    gr.addColorStop(0, 'rgba('+r+','+g+','+b+',1)');
    gr.addColorStop(0.45, 'rgba('+r+','+g+','+b+',.32)');
    gr.addColorStop(1, 'rgba('+r+','+g+','+b+',0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, size*2, size*2);
    return c;
}
var dustNormWarmTx = mkDustTexture(16, 255, 222, 165);
var dustNormCoolTx = mkDustTexture(16, 212, 192, 148);
var dustCoreTx = mkDustTexture(16, 255, 235, 150);

function mkGlowTx(rad, r, g, b){
    var s = Math.ceil(rad*2), c = document.createElement('canvas');
    c.width = c.height = s; var cx = c.getContext('2d');
    var gr = cx.createRadialGradient(rad,rad,0,rad,rad,rad);
    gr.addColorStop(0, 'rgba('+r+','+g+','+b+',1)');
    gr.addColorStop(0.15, 'rgba('+r+','+g+','+b+',0.5)');
    gr.addColorStop(0.4, 'rgba('+r+','+g+','+b+',0.12)');
    gr.addColorStop(1, 'rgba('+r+','+g+','+b+',0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, s, s);
    return c;
}
var dustGlowTx = mkGlowTx(32, 255, 225, 120);

function mkSparkleTexture() {
    var s = 64; var c = document.createElement('canvas'); c.width = c.height = s;
    var cx = c.getContext('2d');
    var gr = cx.createRadialGradient(s/2, s/2, 0, s/2, s/2, s/2);
    gr.addColorStop(0, 'rgba(255,253,244,1)');
    gr.addColorStop(0.15, 'rgba(255,248,228,0.6)');
    gr.addColorStop(0.5, 'rgba(255,248,228,0.1)');
    gr.addColorStop(1, 'rgba(255,248,228,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, s, s);
    cx.globalCompositeOperation = 'lighter';
    cx.strokeStyle = 'rgba(255,251,238,0.8)'; cx.lineWidth = 1.5;
    cx.beginPath();
    cx.moveTo(s/2 - s/3, s/2); cx.lineTo(s/2 + s/3, s/2);
    cx.moveTo(s/2, s/2 - s/3); cx.lineTo(s/2, s/2 + s/3);
    cx.stroke();
    return c;
}
var sparkleTx = mkSparkleTexture();

/* ==================== TOÁN HỌC CƠ BẢN ==================== */
function cl(v,lo,hi){ return v < lo ? lo : v > hi ? hi : v; }
function lp(a,b,t){ return a + (b - a) * t; }
function h2(ix,iy){ var h = ix * 374761393 + iy * 668265263; h = (h ^ (h >> 13)) * 1274126177; return (h & 0x7fffffff) / 0x7fffffff; }
function n2d(x,y){ var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; var sx = fx*fx*(3-2*fx), sy = fy*fy*(3-2*fy); var a = h2(ix,iy), b = h2(ix+1,iy), c = h2(ix,iy+1), d = h2(ix+1,iy+1); return a + (b-a)*sx + (c-a)*sy + (a-b-c+d)*sx*sy; }

/* ==================== WIND & STEERING ==================== */
function wind(x, y, t, layer, out){
    var s = layer === 'top' ? 1.35 : 0.7;
    out.x = -0.0065*s + Math.sin(y*0.0072+t*0.44)*0.0095*s + Math.cos(x*0.0042+t*0.27)*0.006*s + Math.sin(y*0.0018+t*0.1)*0.008*s;
    out.y = 0.0032*s + Math.cos(x*0.0053+t*0.35)*0.0042*s + Math.sin(y*0.0031+t*0.18)*0.003*s + Math.cos(x*0.0022+t*0.08)*0.005*s;
}

function steer(p, t){
    var dx = p.tx-p.x, dy = p.ty-p.y, d = Math.sqrt(dx*dx+dy*dy);
    if(d < EPS) d = EPS;
    var dvx = (dx/d)*p.ms, dvy = (dy/d)*p.ms;
    var sx = dvx-p.vx, sy = dvy-p.vy;
    var sm = Math.sqrt(sx*sx+sy*sy);
    if(sm > p.mf){ sx=(sx/sm)*p.mf; sy=(sy/sm)*p.mf; }
    wind(p.x, p.y, t, p.ly, windTemp); 
    sx += windTemp.x; sy += windTemp.y;
    sx += Math.sin(t*p.wf+p.ph)*p.wa*0.008;
    sy += Math.cos(t*p.wf*0.67+p.ph)*p.wa*0.006;
    p.vx += sx; p.vy += sy;
    var sp = Math.sqrt(p.vx*p.vx+p.vy*p.vy);
    if(sp > p.ms){ p.vx=(p.vx/sp)*p.ms; p.vy=(p.vy/sp)*p.ms; }
    p.x += p.vx; p.y += p.vy;
    var m = 35;
    if(p.x < -m) p.x = W+m; if(p.x > W+m) p.x = -m;
    if(p.y < -m) p.y = H+m; if(p.y > H+m) p.y = -m;
    if(d < p.th){ p.tx = Math.random()*W; p.ty = Math.random()*H; p.th = 35+Math.random()*90; }
}

/* ==================== KHỞI TẠO HẠT BỤI & SPARKLE ==================== */
function mkDust(layer){
    var top = layer === 'top';
    return { 
        x: Math.random()*W, y: Math.random()*H, 
        vx: (Math.random()-0.5)*0.1, vy: (Math.random()-0.5)*0.1, 
        // TỐC ĐỘ GIẢM 30%
        ms: top ? 0.28+Math.random()*0.34 : 0.14+Math.random()*0.2, 
        mf: top ? 0.01+Math.random()*0.011 : 0.005+Math.random()*0.006, 
        // GIỮ NGUYÊN KÍCH THƯỚC GỐC ĐỂ TRÁNH MẤT HẠT
        sz: Math.max(EPS, top ? 1.2+Math.random()*2.2 : 0.4+Math.random()*1.4), 
        op: top ? 0.22+Math.random()*0.38 : 0.1+Math.random()*0.26, 
        tx: Math.random()*W, ty: Math.random()*H, th: 35+Math.random()*85, 
        ly: layer, ph: Math.random()*Math.PI*2, wf: 0.8+Math.random()*2.2, wa: 0.2+Math.random()*0.6 
    };
}

function mkSparkle(layer){
    var top = layer === 'top';
    return { 
        x: Math.random()*W, y: Math.random()*H, 
        vx: (Math.random()-0.5)*0.08, vy: (Math.random()-0.5)*0.08, 
        // TỐC ĐỘ GIẢM 30%
        ms: top ? 0.22+Math.random()*0.26 : 0.10+Math.random()*0.16, 
        mf: top ? 0.012+Math.random()*0.014 : 0.005+Math.random()*0.009, 
        // GIỮ NGUYÊN KÍCH THƯỚC GỐC
        sz: Math.max(EPS, 0.5+Math.random()*1.5), 
        tx: Math.random()*W, ty: Math.random()*H, th: 45+Math.random()*110, 
        ly: layer, ph: Math.random()*Math.PI*2, wf: 0.9+Math.random()*2.5, wa: 0.15+Math.random()*0.45, 
        flSpd: 1.0+Math.random()*3.0, flPh: Math.random()*Math.PI*2, 
        baseOp: top ? 0.88+Math.random()*0.12 : 0.65+Math.random()*0.3 
    };
}

function initParticles() {
    dustB = []; dustT = []; spkB = []; spkT = [];
    var dustBCount = isMobile ? 45 : 80;
    var dustTCount = isMobile ? 25 : 50;
    var spkBCount = isMobile ? 10 : 18;
    var spkTCount = isMobile ? 6 : 12;
    for(var i = 0; i < dustBCount; i++) dustB.push(mkDust('bottom'));
    for(var i = 0; i < dustTCount; i++) dustT.push(mkDust('top'));
    for(var i = 0; i < spkBCount; i++) spkB.push(mkSparkle('bottom'));
    for(var i = 0; i < spkTCount; i++) spkT.push(mkSparkle('top'));
}
initParticles();

/* ==================== VOLUME RAYS ==================== */
function getRayScale(cw){ return 1.0 + cl((cw - 375) / (1920 - 375), 0, 1) * 1.5; }
function mkCanvasRay(layer){
    var sc = getRayScale(W); var dg = Math.sqrt(W*W + H*H);
    var ang = 0.32 + Math.random()*0.4; var tw = (8 + Math.random()*42) * sc; var bw = tw * (2.5 + Math.random()*2.5);
    var len = dg * (3.0 + Math.random()*1.0); var ox = W*0.15 + Math.random()*W; var oy = -H*0.45 + Math.random()*H*0.6;
    var mR_deg = 10 + Math.random()*10; var rS_deg = 0.15 + Math.random()*0.25; var yD = Math.random() > 0.5 ? 1 : -1;
    var numStrips = isMobile ? (8 + Math.floor(Math.random()*4)) : (16 + Math.floor(Math.random()*7));
    var strips = [];
    for(var s = 0; s < numStrips; s++){
        var f = numStrips===1 ? 0 : (s/(numStrips-1)-0.5)*1.1; f += (Math.random()-0.5)*0.008;
        var absF = Math.abs(f); var tIdx = absF < 0.25 ? 0 : (absF < 0.5 ? 1 : 2);
        var w = (12 + Math.random()*10 + absF*40) * sc;
        strips.push({ f:f, w:w, tIdx:tIdx, alpha: (0.11+Math.random()*0.07)*(1-absF*0.35), nSeed: Math.random()*10000, nSpeed: 0.00008+Math.random()*0.00022, nAmp: (3+Math.random()*5)*sc });
    }
    strips.sort(function(a,b){ return a.tIdx - b.tIdx; });
    return { x:ox, y:oy, ang:ang, len:len, tw:tw, bw:bw, sc:sc, op:0, mxOp: 0.38+Math.random()*0.16, age:0, life: 4000+Math.random()*3000, st:'in', fd: 2500+Math.random()*1500, foS:0, yO:0, yD:yD, yS:3, rO:0, rD: Math.random()>0.5 ? 1 : -1, rS: rS_deg*DEG/1000, mR: mR_deg*DEG, bS: 0.0004+Math.random()*0.0006, bP: Math.random()*Math.PI*2, bA: 0.08+Math.random()*0.10, strips:strips, layer:layer, maskSeed: Math.random()*10000, maskSpeed: 0.00012+Math.random()*0.00028 };
}

function upCanvasRay(r, dtMs, t){
    r.age += dtMs;
    if(r.st === 'in'){ var p = cl(r.age/r.fd, 0, 1); r.op = r.mxOp * (1 - Math.pow(1-p, 5)); if(p >= 1) r.st = 'live'; }
    else if(r.st === 'live'){ var br = Math.sin(t*r.bS + r.bP); r.op = r.mxOp * (1 - r.bA + r.bA*(0.5+0.5*br)); r.yO += r.yD * r.yS * (dtMs/1000); r.rO += r.rD * r.rS * dtMs; if(Math.abs(r.rO) > r.mR) r.rD = -r.rD; if(r.age >= r.life){ r.st = 'out'; r.foS = r.age; } }
    else if(r.st === 'out'){ r.yO += r.yD * r.yS * (dtMs/1000); r.rO += r.rD * r.rS * dtMs; if(Math.abs(r.rO) > r.mR) r.rD = -r.rD; var p2 = cl((r.age - r.foS)/r.fd, 0, 1); r.op = r.mxOp * (1 - p2*p2*p2*p2*p2); if(p2 >= 1) r.st = 'dead'; }
}

function drCanvasRay(cx, r, t){
    if(r.op < 0.001) return;
    cx.save(); cx.translate(r.x, r.y+r.yO); cx.rotate(r.ang+r.rO);
    var hl = r.len/2; var midW = lp(r.tw, r.bw, 0.5);
    for(var i = 0; i < r.strips.length; i++){
        var st = r.strips[i]; cx.globalAlpha = r.op * st.alpha;
        var tx = stripTx[st.tIdx]; var ctrX = st.f * midW;
        var nV = (n2d(st.nSeed, t*st.nSpeed) - 0.5)*2*st.nAmp;
        cx.drawImage(tx, ctrX-st.w/2+nV, -hl, st.w, r.len);
    }
    var mSegs = isMobile ? 4 : 8, mSegL = r.len/mSegs;
    for(var m = 0; m < mSegs; m++){
        var my = -hl + m*mSegL; var mr = (m+0.5)/mSegs; var mlw = lp(r.tw, r.bw, mr);
        var mn = n2d(r.maskSeed+m*3, t*r.maskSpeed); var mOp = Math.max(0, (mn-0.2)) * r.op * 0.18;
        if(mOp < 0.001) continue; cx.globalAlpha = mOp; cx.fillRect(-mlw*0.6, my, mlw*1.2, mSegL+1);
    }
    cx.globalAlpha = r.op * 0.04; cx.fillRect(-r.tw*0.08, -hl, r.tw*0.16, r.len);
    cx.globalAlpha = 1; cx.restore();
}

function buildRayCache(rays, cache){
    cache.length = 0;
    for(var i = 0; i < rays.length; i++){
        var r = rays[i]; if(r.op < 0.01 || r.st === 'dead') continue;
        var a = -(r.ang + r.rO);
        cache.push({ x: r.x, y: r.y+r.yO, ca: Math.cos(a), sa: Math.sin(a), hl: r.len/2, tw: r.tw, bw: r.bw, rOp: r.op/r.mxOp });
    }
}

function dustRayLight(d, cache){
    var maxL = 0;
    for(var i = 0; i < cache.length; i++){
        var r = cache[i]; var dx = d.x-r.x, dy = d.y-r.y; var lx = dx*r.ca - dy*r.sa; var ly = dx*r.sa + dy*r.ca;
        if(ly < -r.hl || ly > r.hl) continue;
        var ratio = (ly+r.hl)/r.len; var halfW = lp(r.tw, r.bw, ratio)*0.5; var dist = Math.abs(lx);
        if(dist > halfW*1.15) continue;
        var depth = 1 - dist/(halfW*1.15); depth = depth * depth; var l = depth * r.rOp;
        if(l > maxL) maxL = l;
    }
    return cl(maxL, 0, 1);
}

function manageCanvasRays(dtMs){
    for(var i = raysB.length-1; i >= 0; i--){ upCanvasRay(raysB[i], dtMs, gTime); if(raysB[i].st === 'dead') raysB.splice(i, 1); }
    for(var j = raysT.length-1; j >= 0; j--){ upCanvasRay(raysT[j], dtMs, gTime); if(raysT[j].st === 'dead') raysT.splice(j, 1); }
    var total = raysB.length + raysT.length;
    if(total < MIN_RAYS){ if(Math.random() > 0.5) raysB.push(mkCanvasRay('bottom')); else raysT.push(mkCanvasRay('top')); }
    else if(total < MAX_RAYS && Math.random() < 0.007){ if(Math.random() > 0.5) raysB.push(mkCanvasRay('bottom')); else raysT.push(mkCanvasRay('top')); }
}

/* ==================== VẼ TỔNG HỢP 1 LỚP ==================== */

function drawBackLayer(t){
    cxB.clearRect(0, 0, W, H);
    rayCxB.clearRect(0, 0, W, H);
    if (window.fxSettings.dust) {
        // TÍNH SỐ LƯỢNG HẠT DỰA TRÊN THANH TRƯỢT
        var dustBLimit = Math.floor(dustB.length * (window.fxSettings.dustAmount / 100));
        var spkBLimit = Math.floor(spkB.length * (window.fxSettings.dustAmount / 100));

        for(var i = 0; i < dustBLimit; i++){
            var p = dustB[i]; steer(p, t);
            var lf = dustRayLight(p, raysBCache);
            var op = cl(p.op + Math.sin(t * 0.7 + p.ph) * 0.04, 0, 1);
            
            if(lf > 0.05){
                var gs = p.sz * 6 * (1 + lf * 1.2); 
                cxB.globalAlpha = op * lf * 0.75;
                cxB.drawImage(dustGlowTx, p.x - gs/2, p.y - gs/2, gs, gs);
                var cs = p.sz * 3 * (1 + lf * 0.5); 
                cxB.globalAlpha = Math.min(1, op * (1.2 + lf * 4.5));
                cxB.drawImage(dustCoreTx, p.x - cs, p.y - cs, cs*2, cs*2);
            } else {
                var drawSz = p.sz * 1.2;
                cxB.globalAlpha = op * 0.6;
                cxB.drawImage(dustNormCoolTx, p.x - drawSz, p.y - drawSz, drawSz*2, drawSz*2);
            }
        }
        
        for(var j = 0; j < spkBLimit; j++){
            var sp = spkB[j]; steer(sp, t);
            var raw = Math.sin(t*sp.flSpd+sp.flPh); var flash = Math.pow(Math.max(0, raw), 4);
            var op = sp.baseOp * flash;
            if(op < 0.012) continue;
            var ss = sp.sz * 6; 
            cxB.globalAlpha = op;
            cxB.drawImage(sparkleTx, sp.x - ss, sp.y - ss, ss*2, ss*2);
        }
    }
    if (window.fxSettings.rays) {
        for(var k = 0; k < raysB.length; k++) drCanvasRay(rayCxB, raysB[k], gTime);
    }
    cxB.globalAlpha = 1;
}

function drawTopLayer(t){
    cxT.clearRect(0, 0, W, H);
    rayCxT.clearRect(0, 0, W, H);

     if (window.fxSettings.rays) {
        for(var k = 0; k < raysT.length; k++) drCanvasRay(rayCxT, raysT[k], gTime);
    }

    if (window.fxSettings.dust) {
        // TÍNH SỐ LƯỢNG HẠT DỰA TRÊN THANH TRƯỢT
        var dustTLimit = Math.floor(dustT.length * (window.fxSettings.dustAmount / 100));
        var spkTLimit = Math.floor(spkT.length * (window.fxSettings.dustAmount / 100));

        for(var i = 0; i < dustTLimit; i++){
            var p = dustT[i]; steer(p, t);
            var lf1 = dustRayLight(p, raysBCache);
            var lf2 = dustRayLight(p, raysTCache);
            var lf = lf1 > lf2 ? lf1 : lf2;
            
            var op = cl(p.op + Math.sin(t * 0.7 + p.ph) * 0.04, 0, 1);
            
            if(lf > 0.05){
                var gs = p.sz * 6 * (1 + lf * 1.2);
                cxT.globalAlpha = op * lf * 0.75;
                cxT.drawImage(dustGlowTx, p.x - gs/2, p.y - gs/2, gs, gs);
                var cs = p.sz * 3 * (1 + lf * 0.5);
                cxT.globalAlpha = Math.min(1, op * (1.2 + lf * 4.5));
                cxT.drawImage(dustCoreTx, p.x - cs, p.y - cs, cs*2, cs*2);
            } else {
                var drawSz = p.sz * 1.2;
                cxT.globalAlpha = op * 0.6;
                cxT.drawImage(dustNormWarmTx, p.x - drawSz, p.y - drawSz, drawSz*2, drawSz*2);
            }
        }
        
        for(var j = 0; j < spkTLimit; j++){
            var sp = spkT[j]; steer(sp, t);
            var raw = Math.sin(t*sp.flSpd+sp.flPh); var flash = Math.pow(Math.max(0, raw), 4);
            var op = sp.baseOp * flash;
            if(op < 0.012) continue;
            var ss = sp.sz * 6;
            cxT.globalAlpha = op;
            cxT.drawImage(sparkleTx, sp.x - ss, sp.y - ss, ss*2, ss*2);
        }
    }
    cxT.globalAlpha = 1;
}

/* ==================== VÒNG LẶP CHÍNH ==================== */
var targetFPS = isMobile ? 24 : 30;
var frameInterval = 1000 / targetFPS;
var lastFrame = 0;
var pageVisible = true;
var effectsCanvasCleared = false;
var animationFrameRequested = false;
var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
reducedMotionQuery.addEventListener("change", event => {
    prefersReducedMotion = event.matches;
    scheduleLoop();
});

document.addEventListener("visibilitychange", function(){
    pageVisible = !document.hidden;
    if(pageVisible) {
        lastT = performance.now();
        scheduleLoop();
    }
});
window.addEventListener("fxsettingschange", scheduleLoop);

setTimeout(function(){ raysB.push(mkCanvasRay('bottom')); }, 180);
setTimeout(function(){ raysT.push(mkCanvasRay('top')); }, 1100);
setTimeout(function(){ raysB.push(mkCanvasRay('bottom')); }, 2600);
setTimeout(function(){ raysT.push(mkCanvasRay('top')); }, 4200);
setTimeout(function(){ raysB.push(mkCanvasRay('bottom')); }, 6800);

function loop(now){
    animationFrameRequested = false;
    if (!pageVisible || prefersReducedMotion || (!window.fxSettings.dust && !window.fxSettings.rays)) {
        if (!effectsCanvasCleared) {
            cxB.clearRect(0, 0, W, H);
            cxT.clearRect(0, 0, W, H);
            rayCxB.clearRect(0, 0, W, H);
            rayCxT.clearRect(0, 0, W, H);
            effectsCanvasCleared = true;
        }
        return;
    }
    effectsCanvasCleared = false;
    if(now - lastFrame < frameInterval){ scheduleLoop(); return; }
    lastFrame = now;

    var dt = (now - lastT) / 1000; if(dt > 0.1) dt = 0.1; lastT = now; gTime += dt;
    var dtMs = dt * 1000;

    if (window.fxSettings.rays) {
        buildRayCache(raysB, raysBCache);
        buildRayCache(raysT, raysTCache);
        manageCanvasRays(dtMs);
    } else {
        raysBCache.length = 0;
        raysTCache.length = 0;
    }

    drawBackLayer(gTime);
    drawTopLayer(gTime);

    scheduleLoop();
}

function scheduleLoop() {
    if (animationFrameRequested || !pageVisible) return;
    animationFrameRequested = true;
    requestAnimationFrame(loop);
}

scheduleLoop();

})();
}
