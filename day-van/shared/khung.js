/* Khung chung cho 10 trang "chất liệu" - sân khấu 1600x900, vẽ đúng giây t (window.render(t)).
   Thêm #t=5&dung vào địa chỉ để đứng hình ở giây 5. */
(function () {
  const W = 1600, H = 900, K = { W, H, k: 1, T: 12 };
  K.rng = function (seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  const P = new Uint8Array(512);
  { const r = K.rng(7), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
  const hsh = (x, y) => P[P[x & 255] + (y & 255)] / 255;
  K.noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  K.fbm = (x, y, o = 4) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * K.noise(x * f, y * f); n += a; a *= .5; f *= 2; } return s / n; };
  K.clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.ss = (a, b, x) => { const t = K.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  K.eo = t => 1 - Math.pow(1 - K.clamp(t), 3);
  K.back = t => { t = K.clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  K.mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  K.css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  /* tấm vẽ sẵn (vẽ một lần, dán lại mỗi khung) */
  K.tam = function (w, h, fn) { const c = document.createElement('canvas'); c.width = Math.ceil(w * K.k); c.height = Math.ceil(h * K.k); const x = c.getContext('2d'); x.scale(K.k, K.k); fn(x); return c; };
  /* hạt giấy: đốm sáng tối ngẫu nhiên */
  K.hat = function (manh = 22, seed = 3, buoc = 2) {
    const w = W / buoc | 0, h = H / buoc | 0, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), im = x.createImageData(w, h), r = K.rng(seed);
    for (let i = 0; i < w * h; i++) { const v = r(), d = v < .5 ? 0 : 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = d; im.data[i * 4 + 3] = Math.abs(v - .5) * 2 * manh * r(); }
    x.putImageData(im, 0, 0); return c;
  };
  /* chữ hiện dần + trôi nhẹ, tự mờ ở cuối vòng */
  K.chu = function (ctx, s, x, y, o) {
    const t = o.t, t0 = o.t0 || 0, d = o.d || .8, a = K.ss(t0, t0 + d, t) * (1 - K.ss(K.T - .9, K.T - .3, t));
    if (a <= 0) return;
    ctx.save(); ctx.letterSpacing = '0px'; ctx.fontStretch = 'normal'; ctx.globalAlpha = a * (o.al || 1); ctx.font = o.f; ctx.fillStyle = o.c; ctx.textAlign = o.a || 'left'; ctx.textBaseline = 'alphabetic';
    const rong = ctx.measureText(s).width, toiDa = o.w || (o.a === 'right' ? x - 60 : o.a === 'center' ? Math.min(x, W - x) * 2 - 120 : W - 60 - x);
    if (rong > toiDa) ctx.font = o.f.replace(/(\d+)px/, (_, n) => ((n * toiDa / rong) | 0) + 'px');   // chữ dài quá thì tự co
    const yy = y + (1 - K.eo((t - t0) / d)) * (o.dy == null ? 26 : o.dy);
    if (o.bong) { ctx.fillStyle = o.bong; ctx.fillText(s, x + (o.bx || 3), yy + (o.by || 4)); ctx.fillStyle = o.c; }
    if (o.vien) { ctx.lineWidth = o.vw || 8; ctx.strokeStyle = o.vien; ctx.lineJoin = 'round'; ctx.strokeText(s, x, yy); }
    ctx.fillText(s, x, yy); ctx.restore();
  };
  /* ===== CHỮ KIỂU TẠP CHÍ HÌNH ẢNH - dùng chung cho 10 chất liệu (cô chốt 17/11/2026: font tròn "quá AI", học kiểu chữ các mẫu website portfolio)
     Tiêu đề trưng bày khổng lồ (xếp chồng, trồi lên từ khe) + dòng dẫn + các ý đánh số 01 02 03 kẻ mảnh + ghi chú 3 góc nhỏ viết hoa giãn chữ.
     Dữ liệu trang: mon (góc trên trái), so (bài - góc trên phải, kèm số trang), t1 (+ t2) tiêu đề, phu hoặc dan (dòng dẫn), y (các ý).
     c = cấu hình của từng chất liệu: {x, y, w, can: left|right|center, t0, ten, metaTrai, metaPhai, yMax, khoangDan,
       to: {f: co => 'font', co, lh, hoa, stretch, gian, mau, sau: [màu, dx, dy], bong, vien: [màu, độ dày], maxDong},
       dan: {f, mau, bong}, ds: {f, mau, so, mauSo, ke, bong}, nho: {f, mau}, trangTri(x, t, info)} */
  K.tapChi = function (x, t, c) {
    const d = K.d || {}, N = K.N || 1, a0 = 1 - K.ss(K.T - .9, K.T - .3, t), hien = (t0, dd = .8) => K.ss(t0, t0 + dd, t) * a0, p2 = n => String(n).padStart(2, '0');
    const can = c.can || 'left', X = c.x, Wm = c.w || 560, T0 = c.t0 == null ? 1.2 : c.t0, nho = c.nho || {}, fN = nho.f || '"Space Grotesk"', mN = nho.mau || 'rgba(255,255,255,.8)';
    const meta = (s, px, py, al, t0, co = 16, al2 = 1) => { const a = hien(t0); if (a <= 0 || !s) return; x.save(); x.globalAlpha = a * al2; x.font = `500 ${co}px ${fN}`; x.letterSpacing = '3px'; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillStyle = mN; x.fillText(String(s).toUpperCase(), px, py); x.restore(); };
    const mx0 = c.metaTrai == null ? 72 : c.metaTrai, mx1 = c.metaPhai == null ? W - 72 : c.metaPhai;
    const vTD = c.phan !== 'con', vCon = c.phan !== 'td';   /* phan: 'td' = chỉ tiêu đề (để dựng đứng) · 'con' = phần chữ còn lại · bỏ trống = cả hai */
    if (vCon) meta(d.mon, mx0, 70, 'left', .5); if (vCon) meta((d.so ? d.so + ' — ' : '') + p2(K.i + 1) + ' / ' + p2(N), mx1, 70, 'right', .6);
    if (c.ten && vCon) meta(c.ten, can === 'right' ? mx1 : mx0, H - 46, can === 'right' ? 'right' : 'left', .7, 13, .65);
    const TD = c.to, chuoi = [d.t1, d.t2].filter(Boolean).join(' '), S = TD.hoa ? chuoi.toUpperCase() : chuoi;
    const datFont = co => { x.font = TD.f(co); x.fontStretch = TD.stretch || 'normal'; x.letterSpacing = (TD.gian || 0) + 'px'; };
    const tach = co => { x.save(); datFont(co); const L = []; let cur = ''; for (const w of S.split(/\s+/).filter(Boolean)) { const th = cur ? cur + ' ' + w : w; if (cur && x.measureText(th).width > Wm) { L.push(cur); cur = w; } else cur = th; } if (cur) L.push(cur); x.restore(); return L; };   /* save/restore: độ giãn chữ tiêu đề không lây sang dòng khác */
    const ny = (d.y || []).length, lhk = TD.lh || .98, kd = c.khoangDan || 66, cao = (co, L) => co * .95 + (L.length - 1) * co * lhk + kd + 84 + Math.max(0, ny - 1) * 68 + 20;
    let co = TD.co || 160, L = tach(co);
    while (co > 56) { x.save(); datFont(co); const quaRong = L.some(l => x.measureText(l).width > Wm * 1.06); x.restore(); if (L.length > (TD.maxDong || 2) || quaRong || c.y + cao(co, L) > (c.yMax || H - 84)) { co -= 6; L = tach(co); } else break; }
    const lh = co * lhk, y0 = c.y + co * .95;
    if (vTD) L.forEach((l, k) => { const t0 = T0 + k * .2, u = K.eo((t - t0) / .6); if (u <= 0 || a0 <= 0) return; const y = y0 + k * lh, dy = (1 - u) * co;
      x.save(); x.globalAlpha = a0; x.beginPath(); x.rect(0, y - co * 1.3, W, co * 1.55); x.clip(); datFont(co); x.textAlign = can; x.textBaseline = 'alphabetic';
      if (TD.sau) { x.fillStyle = TD.sau[0]; x.fillText(l, X + TD.sau[1], y + dy + TD.sau[2]); }
      if (TD.bong) { x.shadowColor = TD.bong; x.shadowBlur = TD.bongB == null ? 14 : TD.bongB; x.shadowOffsetX = 5; x.shadowOffsetY = 9; }
      if (TD.vien) { x.lineJoin = 'round'; x.lineWidth = TD.vien[1]; x.strokeStyle = TD.vien[0]; x.strokeText(l, X, y + dy); x.shadowColor = 'transparent'; }
      x.fillStyle = TD.mau; x.fillText(l, X, y + dy); x.restore(); });
    x.save(); datFont(co); const rongTD = Math.max(1, ...L.map(l => x.measureText(l).width)); x.restore();
    const yDuoi = y0 + (L.length - 1) * lh, info = { yTren: c.y, yDuoi, rong: rongTD, co, xTrai: can === 'left' ? X : can === 'right' ? X - rongTD : X - rongTD / 2, xPhai: can === 'left' ? X + rongTD : can === 'right' ? X : X + rongTD / 2 };
    if (c.trangTri && vTD) c.trangTri(x, t, info);
    if (!vCon) return;
    const yDan = yDuoi + kd, dan = d.dan || d.phu || '';
    if (dan && c.dan) K.chu(x, dan, X, yDan, { t, t0: T0 + .7, f: c.dan.f, c: c.dan.mau, a: can, dy: 18, w: Wm, bong: c.dan.bong, bx: 2, by: 3 });
    const D = c.ds; (d.y || []).forEach((s, i) => { const t0 = T0 + 1.3 + i * .5, y = yDan + 84 + i * 68, a = hien(t0, .6);
      x.save(); x.font = D.f; const tw = Math.min(x.measureText(s).width, Wm - 60); x.restore();
      let xs, xn, an = can, at = can, xk0, wk;
      if (can === 'left') { xn = X; xs = X + 54; xk0 = X; wk = Wm * .92; }
      else if (can === 'right') { xn = X; xs = X - 54; xk0 = X - Wm * .92; wk = Wm * .92; }
      else { xs = X + 27; xn = X + 27 - tw / 2 - 16; an = 'right'; at = 'center'; xk0 = X - Wm * .42; wk = Wm * .84; }
      if (a > 0 && D.ke) { const r = K.eo((t - t0) / .7); x.save(); x.globalAlpha = a; x.fillStyle = D.ke; x.fillRect(can === 'right' ? xk0 + wk * (1 - r) : xk0, y - 46, wk * r, 1.5); x.restore(); }
      K.chu(x, p2(i + 1), xn, y, { t, t0, f: D.so, c: D.mauSo, a: an, dy: 12, bong: D.bong, bx: 2, by: 3 });
      K.chu(x, s, xs, y, { t, t0: t0 + .05, f: D.f, c: D.mau, a: at, dy: 12, w: Wm - 60, bong: D.bong, bx: 2, by: 3 }); });
  };
  /* ===== DỰNG LỚP (học video "chữ dựng"): trang nằm phẳng -> máy quay hạ thấp -> từng thành phần bong khỏi giấy, DỰNG ĐỨNG lên (hoặc NÂNG lên thành tầng), đổ bóng xuống trang.
     o.trang(x,t): phần nằm yên trên giấy.  o.tren(x,t): chữ phẳng vẽ sau cùng trên giấy.
     o.vat: [{ hop:[x,y,w,h] | (t)=>[..] (bản lề = cạnh đáy), ve(x,t) | anh (tấm vẽ sẵn, hoặc (t)=>tấm), t0 (giây bắt đầu dựng), kieu:'dung'|'nang', cao (nâng cao bao nhiêu), al(t) }]
     o.ban = màu mặt bàn, o.bong = màu bóng, o.dam = độ đậm bóng. Máy quay: K.cam(t) - phẳng 0-4,2 s, hạ thấp 4,2-6,4 s, lia nhẹ, dựng lại phẳng 11-12,9 s.
     Chữ tạp chí: tiêu đề làm MỘT vật dựng đứng = K.tapChi(x, t, {...TAPCHI, phan: 'td'}); phần chữ còn lại vẽ phẳng trong o.tren = {...TAPCHI, phan: 'con'}. ===== */
  K.cam = function (t) { const a = K.ss(4.2, 6.4, t) * (1 - K.ss(11, 12.9, t)); return { a, th: 1.02 * a, zoom: 1 + .08 * a, dy: -10 * a, px: (150 + Math.sin((t - 6) * .4) * 40) * a, lx: .55 * Math.sin((t - 5.5) * .55), ly: 1.15 }; };   /* px: lia sang phải để cột chữ bên trái không lọt khỏi khung */
  K.dung3d = function (ctx, t, o) {
    const k = K.k, c = (o.cam || K.cam)(t), F = 1700, cx = W / 2, cy = H / 2, ct = Math.cos(c.th), st = Math.sin(c.th);
    if (!o._tr) { o._tr = K.tam(W, H, () => { }); o._x = o._tr.getContext('2d'); }
    const tr = o._tr, xp = o._x; xp.setTransform(k, 0, 0, k, 0, 0); xp.globalAlpha = 1; xp.globalCompositeOperation = 'source-over'; xp.clearRect(0, 0, W, H);
    xp.save(); o.trang(xp, t); xp.restore();
    const ds = [];
    for (const v of o.vat) {
      const b = typeof v.hop === 'function' ? v.hop(t) : v.hop, al = v.al ? v.al(t) : 1; if (al <= 0) continue;
      const t0 = v.t0 == null ? 5 : v.t0, r = c.a > 0 ? K.ss(t0, t0 + 1, t) * (1 - K.ss(10.3, 11.2, t)) : 0;
      let img = typeof v.anh === 'function' ? v.anh(t) : v.anh;
      if (!img) {
        if (!v._c) { v._c = K.tam(b[2], b[3], () => { }); v._x = v._c.getContext('2d'); }
        const xe = v._x; xe.setTransform(1, 0, 0, 1, 0, 0); xe.clearRect(0, 0, v._c.width, v._c.height); xe.setTransform(k, 0, 0, k, -b[0] * k, -b[1] * k);
        xe.save(); v.ve(xe, t, r); xe.restore(); img = v._c;
      }
      if (r <= .0005) { xp.globalAlpha = al; xp.drawImage(img, b[0], b[1], b[2], b[3]); xp.globalAlpha = 1; continue; }
      /* hình bóng: tô đặc phần có nét của vật */
      if (!v._s) { v._s = document.createElement('canvas'); v._s.width = img.width; v._s.height = img.height; v._ok = false; }
      if (!v.anh || v._sa !== img) { v._sa = img; const xs = v._s.getContext('2d'); xs.setTransform(1, 0, 0, 1, 0, 0); xs.globalCompositeOperation = 'source-over'; xs.clearRect(0, 0, v._s.width, v._s.height); xs.drawImage(img, 0, 0); xs.globalCompositeOperation = 'source-in'; xs.fillStyle = o.bong || 'rgb(26,28,44)'; xs.fillRect(0, 0, v._s.width, v._s.height); }
      const u0 = (v.cao || 0) * r, nang = v.kieu === 'nang', ph = nang ? 0 : r * 1.5708, sp = Math.sin(ph), cp = Math.cos(ph), yb = b[1] + b[3];
      xp.save(); xp.globalAlpha = (o.dam || .4) * Math.min(1, r * 3) * al; try { xp.filter = 'blur(' + (1.5 + 5 * r) + 'px)'; } catch (e) { }
      if (nang) xp.drawImage(v._s, b[0] + c.lx * u0, b[1] + c.ly * u0 * .7, b[2], b[3]);
      else { const d = cp - c.ly * sp; xp.transform(1, 0, -c.lx * sp, d, b[0] + c.lx * (sp * b[3] + u0), yb + c.ly * u0 - b[3] * d); xp.drawImage(v._s, 0, 0, b[2], b[3]); }
      xp.restore(); try { xp.filter = 'none'; } catch (e) { }
      ds.push({ v, img, b, r, ph, u0, nang, al, yb });
    }
    if (o.tren) { xp.save(); o.tren(xp, t); xp.restore(); }
    if (c.a <= 0) { ctx.drawImage(tr, 0, 0, W, H); return; }
    /* ánh sáng cửa sổ quét trên giấy */
    const gx = W * (.5 + c.lx), g = xp.createLinearGradient(gx - 700, 0, gx + 700, H); g.addColorStop(0, 'rgba(10,12,30,.30)'); g.addColorStop(.45, 'rgba(255,244,214,.10)'); g.addColorStop(.6, 'rgba(255,244,214,.10)'); g.addColorStop(1, 'rgba(10,12,30,.34)');
    xp.globalAlpha = c.a; xp.fillStyle = g; xp.fillRect(0, 0, W, H); xp.globalAlpha = 1;
    const prj = (Y, u, ph, u0) => { const yv = (Y - cy) * ct - u * Math.cos(c.th - ph) - u0 * st, z = -(Y - cy) * st + u * Math.sin(c.th - ph) - u0 * ct, s = F / (F + z) * c.zoom; return [cy + c.dy + yv * s, s]; };
    const dai = (img, sx, sy, sw, sh, X, w, p0, p1) => { const k2 = K.k, y0 = Math.round(p0[0] * k2) / k2, y1 = Math.round(p1[0] * k2) / k2; if (y1 <= y0) return; const s = (p0[1] + p1[1]) / 2; ctx.drawImage(img, sx, sy, sw, sh, cx + c.px + (X - cx) * s, y0, w * s, y1 - y0); };   /* mép dải làm tròn đúng hàng điểm ảnh: các dải khít nhau, không hở khe cũng không chồng (chồng làm mực trong suốt đậm thành vệt) */
    /* mặt bàn + bóng tờ giấy + tờ giấy */
    ctx.fillStyle = o.ban || '#17181d'; ctx.fillRect(0, 0, W, H);
    const gb = ctx.createRadialGradient(cx + c.lx * 500, H * .55, 100, cx, H * .5, 1100); gb.addColorStop(0, 'rgba(255,240,210,.16)'); gb.addColorStop(1, 'rgba(0,0,0,.45)'); ctx.fillStyle = gb; ctx.fillRect(0, 0, W, H);
    { const a = prj(0, 0, 0, 0), b2 = prj(H, 0, 0, 0), ox = 18 * c.a + c.lx * 20, oy = 22 * c.a; ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.moveTo(cx + c.px - cx * a[1] + ox, a[0] + oy); ctx.lineTo(cx + c.px + cx * a[1] + ox, a[0] + oy); ctx.lineTo(cx + c.px + cx * b2[1] + ox, b2[0] + oy); ctx.lineTo(cx + c.px - cx * b2[1] + ox, b2[0] + oy); ctx.fill(); }
    const B = 4;
    for (let Y = 0; Y < H; Y += B) dai(tr, 0, Y * k, tr.width, B * k, 0, W, prj(Y, 0, 0, 0), prj(Y + B, 0, 0, 0));
    ds.sort((p, q) => p.nang || q.nang ? (p.v.cao || 0) - (q.v.cao || 0) : p.yb - q.yb);
    for (const e of ds) {
      const b = e.b, kk = e.img.height / b[3], kx = e.img.width / b[2]; ctx.globalAlpha = e.al;
      if (e.nang) {   /* tầng nâng: chỉ vẽ phần nằm trong khổ trang (cắt lề thừa của tấm giấy) */
        const x0 = Math.max(b[0], 0), x1 = Math.min(b[0] + b[2], W); if (x1 <= x0) continue;
        for (let iy = 0; iy < b[3]; iy += B) { const Y = b[1] + iy; if (Y < 0 || Y >= H) continue; dai(e.img, (x0 - b[0]) * kx, iy * kk, (x1 - x0) * kx, B * kk, x0, x1 - x0, prj(Y, 0, 0, e.u0), prj(Y + B, 0, 0, e.u0)); }
      }
      else for (let iy = 0; iy < b[3]; iy += B) dai(e.img, 0, iy * kk, e.img.width, B * kk, b[0], b[2], prj(e.yb, b[3] - iy, e.ph, e.u0), prj(e.yb, b[3] - iy - B, e.ph, e.u0));
    }
    ctx.globalAlpha = 1;
  };
  K.phu = function (ctx, t, mau) { const a = 1 - K.ss(0, .9, t) + K.ss(K.T - .5, K.T, t); if (a > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = mau; ctx.fillRect(0, 0, W, H); ctx.restore(); } };
  K.chay = function (o) {
    K.T = o.tong || 12; const DL = o.dl || [{}], N = DL.length; K.N = N; window.TONG = K.T * N; K.d = DL[0]; K.i = 0;
    const st = document.createElement('style');
    st.textContent = `html,body{margin:0;height:100%;background:${o.nen || '#111'};overflow:hidden}canvas{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}`;
    document.head.appendChild(st);
    const cv = document.getElementById('c'), ctx = cv.getContext('2d');
    K.k = Math.min(window.devicePixelRatio || 1, o.kmax || 1.5);
    cv.width = W * K.k; cv.height = H * K.k;
    const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; };
    fit(); addEventListener('resize', fit);
    const hp = new URLSearchParams(location.hash.slice(1)), dung = hp.has('dung'), t1 = parseFloat(hp.get('t') || '0');
    /* render(t): t chạy suốt cả bộ; mỗi trang dài K.T giây, dữ liệu trang hiện tại nằm ở K.d */
    window.render = function (t) { t = ((t % TONG) + TONG) % TONG; K.i = Math.min(N - 1, Math.floor(t / K.T)); K.d = DL[K.i]; ctx.setTransform(K.k, 0, 0, K.k, 0, 0); o.ve(ctx, t - K.i * K.T); };
    const go = () => {
      if (o.dung) o.dung(ctx);
      window.__ready = true;
      if (dung) { window.render(t1); return; }
      let tt = t1, truoc = performance.now(), nghi = false;
      const lap = n => { if (!nghi) tt += (n - truoc) / 1000; truoc = n; window.render(tt); requestAnimationFrame(lap); };
      requestAnimationFrame(lap);
      /* -> trang sau, <- trang trước, phím cách = dừng / chạy */
      addEventListener('keydown', e => {
        const i = Math.floor((((tt % TONG) + TONG) % TONG) / K.T);
        if (e.key === 'ArrowRight' || e.key === 'PageDown') tt = (i + 1) * K.T;
        else if (e.key === 'ArrowLeft' || e.key === 'PageUp') tt = (i - 1 + N) % N * K.T;
        else if (e.key === ' ') { nghi = !nghi; e.preventDefault(); }
      });
    };
    const fs = (o.fonts || []).map(f => { try { return document.fonts.load(f, 'Ắ ệ ơ ư').catch(() => 0); } catch (e) { return 0; } });   /* một mục font sai không làm hỏng cả lượt nạp */
    Promise.race([Promise.all(fs), new Promise(r => setTimeout(r, 4000))]).then(go, go);
  };
  window.K = K;
})();
