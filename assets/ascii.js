// Kort AI 风格高密度字符点阵渲染引擎（零图片，纯字符疏密 + 靛蓝透明度成像）
(function () {
  var RAMP = " .·:-=+*xcoa01#%@";
  var RLEN = RAMP.length;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 辅助伪随机大陆纹理噪声
  function hashNoise(x, y, z) {
    var v =
      Math.sin(x * 3.1 + y * 1.7 + z * 2.3) * 0.5 +
      Math.cos(x * 6.4 - z * 4.9 + y * 3.2) * 0.3 +
      Math.sin(y * 8.2 + x * 4.1) * 0.2;
    return v;
  }

  // 7 种 3D / 参数化字符雕塑场函数：输入归一化 [-1, 1] 坐标 (nx, ny) 与时间 t，返回亮度 [0..1]
  var SHAPES = {
    // 1. Hero 旋转地球（带经纬暗纹与大陆疏密层次）
    globe: function (nx, ny, t) {
      var rx = nx * 1.04;
      var ry = ny * 1.04;
      var r2 = rx * rx + ry * ry;
      if (r2 > 1) {
        // 外部微弱散点大气晕
        var halo = 1.14 - Math.sqrt(r2);
        if (halo > 0 && hashNoise(nx * 9, ny * 9, t * 0.2) > 0.42) return halo * 1.1;
        return 0;
      }
      var nz = Math.sqrt(1 - r2);
      // 倾角 0.32 rad 旋转
      var tilt = 0.28;
      var cy = ry * Math.cos(tilt) - nz * Math.sin(tilt);
      var cz = ry * Math.sin(tilt) + nz * Math.cos(tilt);
      var rot = t * 0.45 + 0.8;
      var wx = rx * Math.cos(rot) + cz * Math.sin(rot);
      var wz = -rx * Math.sin(rot) + cz * Math.cos(rot);

      var land = hashNoise(wx, cy, wz);
      var isLand = land > 0.04 ? 0.34 : 0.06;
      var lon = Math.atan2(wx, wz);
      var lat = Math.asin(Math.max(-1, Math.min(1, cy)));
      var grid =
        Math.abs(Math.sin(lon * 8)) < 0.09 || Math.abs(Math.sin(lat * 6)) < 0.08 ? 0.14 : 0;

      // 右上侧主光源，模拟 Kort AI 左淡右深半影立体感
      var light = Math.max(0.05, 0.52 * rx - 0.18 * ry + 0.68 * nz);
      var rim = Math.pow(1 - nz, 2.2) * 0.22;
      return Math.min(1, light * (0.42 + isLand + grid) + rim);
    },

    // 2. 土星环雕塑（step_11_shot_1：带倾角星环 + 双小卫星）
    saturn: function (nx, ny, t) {
      var ang = -0.36;
      var ca = Math.cos(ang);
      var sa = Math.sin(ang);
      var ux = nx * ca - ny * sa;
      var uy = nx * sa + ny * ca;

      var val = 0;
      // 双卫星
      var m1 = Math.hypot(nx + 0.54, ny + 0.62);
      if (m1 < 0.11) val = Math.max(val, (1 - m1 / 0.11) * 0.72);
      var m2 = Math.hypot(nx - 0.36, ny - 0.66);
      if (m2 < 0.07) val = Math.max(val, (1 - m2 / 0.07) * 0.55);

      // 椭圆环（前环 + 后环遮挡）
      var ringRx = ux / 0.96;
      var ringRy = uy / 0.27;
      var rr = Math.sqrt(ringRx * ringRx + ringRy * ringRy);
      var inSphere = nx * nx + ny * ny < 0.36; // R = 0.60
      if (rr > 0.72 && rr < 1.02) {
        var behind = uy < 0 && inSphere;
        if (!behind) {
          var band = 0.5 + 0.45 * Math.sin((rr - 0.72) * 32 - t * 1.2);
          val = Math.max(val, 0.28 + band * 0.48);
        }
      }

      // 主星体
      var sr = (nx * nx + ny * ny) / 0.36;
      if (sr <= 1) {
        var sz = Math.sqrt(1 - sr);
        var stripes = 0.14 * Math.sin(uy * 16 + t * 0.8);
        var shade = Math.max(0.08, 0.42 * (nx / 0.6) - 0.28 * (ny / 0.6) + 0.72 * sz) + stripes;
        // 前环投影横跨球面
        if (uy > 0 && rr > 0.72 && rr < 1.02) {
          val = Math.max(val, 0.78);
        } else {
          val = Math.max(val, Math.min(0.96, shade * 0.92));
        }
      }
      return val;
    },

    // 3. 有机脉冲流体雕塑（step_11_shot_3）
    blob: function (nx, ny, t) {
      var a = Math.atan2(ny, nx);
      var r = Math.hypot(nx * 1.08, ny * 0.94);
      var deform =
        0.74 +
        0.11 * Math.sin(a * 3 + t * 0.9) +
        0.07 * Math.cos(a * 5 - t * 1.1) +
        0.05 * Math.sin(ny * 4 + t);
      if (r > deform) return 0;
      var zn = Math.sqrt(Math.max(0, 1 - (r / deform) * (r / deform)));
      var ripple = 0.16 * Math.sin(r * 18 - t * 2.1);
      var shade = 0.35 + 0.48 * zn + 0.22 * nx + ripple;
      return Math.max(0.08, Math.min(1, shade));
    },

    // 4. 涡轮辐条轮盘（step_8_shot_2 卡片 2）
    wheel: function (nx, ny, t) {
      var r = Math.hypot(nx, ny);
      if (r > 0.88) return 0;
      var a = Math.atan2(ny, nx) - t * 0.45;
      var rim = Math.abs(r - 0.78) < 0.075 ? 0.72 * (1 - Math.abs(r - 0.78) / 0.075) : 0;
      var core = r < 0.16 ? 0.65 * (1 - r / 0.16) : 0;
      // 5 条弯曲叶片
      var bladeAngle = a + r * 1.35;
      var spoke = Math.pow(Math.max(0, Math.cos(bladeAngle * 2.5)), 7);
      var body = r > 0.12 && r < 0.76 ? spoke * 0.78 : 0;
      return Math.min(1, Math.max(rim, core, body));
    },

    // 5. 同心圆环 Torus（step_8_shot_2 卡片 4）
    torus: function (nx, ny, t) {
      var r = Math.hypot(nx, ny * 1.06);
      if (r > 0.9 || r < 0.2) return 0;
      var tube = 1 - Math.abs(r - 0.56) / 0.32;
      if (tube <= 0) return 0;
      var wave = 0.18 * Math.sin(r * 26 - t * 1.6) + 0.14 * Math.cos(Math.atan2(ny, nx) * 2 + t * 0.7);
      return Math.max(0.06, Math.min(1, Math.pow(tube, 0.75) * 0.78 + wave));
    },

    // 6. 极简人物剪影半身像（step_8_shot_2 下排卡片 2）
    bust: function (nx, ny, t) {
      // 头部椭圆
      var hx = nx / 0.34;
      var hy = (ny + 0.22) / 0.38;
      var head = hx * hx + hy * hy;
      // 颈部
      var neck = Math.abs(nx) < 0.16 && ny > 0.06 && ny < 0.36 ? 1 - Math.abs(nx) / 0.18 : 0;
      // 肩部曲线
      var shoulderTop = 0.30 + Math.pow(Math.abs(nx) / 0.92, 1.8) * 0.42;
      var shoulder = ny >= shoulderTop && Math.abs(nx) < 0.92 ? 1 : 0;

      var v = 0;
      if (head <= 1) {
        var hz = Math.sqrt(1 - head);
        // 轮廓深、中间柔光留白（精确还原原图线描立体感）
        var edge = Math.pow(1 - hz, 1.35) * 0.88 + 0.16;
        v = Math.max(v, edge + 0.12 * nx);
      }
      if (neck > 0) {
        v = Math.max(v, 0.22 + Math.pow(Math.abs(nx) / 0.13, 1.4) * 0.55);
      }
      if (shoulder > 0) {
        var sEdge = Math.abs(ny - shoulderTop) < 0.11 ? 0.78 : 0.28 + (ny - shoulderTop) * 0.45;
        v = Math.max(v, sEdge);
      }
      if (v <= 0) return 0;
      var breath = 0.05 * Math.sin(ny * 8 - t * 0.9);
      return Math.max(0.06, Math.min(0.95, v + breath));
    },

    // 7. 正弦波束流（step_8_shot_2 下排卡片 4）
    helix: function (nx, ny, t) {
      // 自右上向左下延展的渐宽正弦丝带
      var u = (ny + 0.85) / 1.7; // 0 (top) -> 1 (bottom)
      if (u < 0 || u > 1) return 0;
      var amp = 0.14 + u * 0.44;
      var center = Math.sin(ny * 5.6 - t * 1.4) * amp + (0.22 - u * 0.25);
      var thick = 0.075 + u * 0.055;
      var d = Math.abs(nx - center);
      if (d > thick) return 0;
      var core = 1 - d / thick;
      return Math.min(0.96, Math.pow(core, 0.7) * (0.48 + u * 0.46));
    },
  };

  function mountAscii(canvas, shapeName, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d");
    var state = {
      shape: shapeName || "globe",
      morphTo: null,
      morphP: 0,
      visible: true,
      cellW: opts.cellW || 6.2,
      cellH: opts.cellH || 9.6,
      fontSize: opts.fontSize || 8.5,
    };

    var cols = 40;
    var rows = 24;
    var w = 240;
    var h = 240;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      w = rect.width;
      h = rect.height;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.max(20, Math.floor(w / state.cellW));
      rows = Math.max(14, Math.floor(h / state.cellH));
      draw(performance.now());
    }
    resize();
    window.addEventListener("resize", resize);

    function draw(now) {
      var t = reduceMotion ? 0.8 : now * 0.001;
      ctx.clearRect(0, 0, w, h);
      ctx.font = state.fontSize + 'px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      var fnA = SHAPES[state.shape] || SHAPES.globe;
      var fnB = state.morphTo ? SHAPES[state.morphTo] : null;
      if (fnB) {
        state.morphP = Math.min(1, state.morphP + (reduceMotion ? 1 : 0.045));
        if (state.morphP >= 1) {
          state.shape = state.morphTo;
          state.morphTo = null;
          state.morphP = 0;
          fnA = SHAPES[state.shape];
          fnB = null;
        }
      }

      var padX = (w - cols * state.cellW) * 0.5;
      var padY = (h - rows * state.cellH) * 0.5;
      var scale = Math.min(cols * state.cellW, rows * state.cellH) * 0.48;

      for (var r = 0; r < rows; r++) {
        var py = padY + (r + 0.5) * state.cellH;
        var ny = (py - h * 0.5) / scale;
        for (var c = 0; c < cols; c++) {
          var px = padX + (c + 0.5) * state.cellW;
          var nx = (px - w * 0.5) / scale;

          var v = fnA(nx, ny, t);
          if (fnB) {
            var vb = fnB(nx, ny, t);
            v = v * (1 - state.morphP) + vb * state.morphP;
          }
          if (v <= 0.035) continue;

          // 轻微抖动让字符点阵呈现代码流质感
          var jitter = ((c * 7 + r * 13) % 5) * 0.025;
          var lv = Math.min(0.999, Math.max(0, v + jitter));
          var idx = Math.max(1, Math.floor(lv * RLEN));
          var alpha = Math.min(0.96, 0.14 + lv * 0.84);

          ctx.fillStyle = "rgba(63, 71, 198, " + alpha.toFixed(3) + ")";
          ctx.fillText(RAMP[idx], px, py);
        }
      }
    }

    var last = 0;
    var interval = opts.fps ? 1000 / opts.fps : 65; // ~15fps 既有复古终端帧感又极省电
    function tick(now) {
      if (state.visible && now - last >= interval) {
        last = now;
        draw(now);
      }
      if (!reduceMotion) requestAnimationFrame(tick);
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          state.visible = en.isIntersecting;
          if (state.visible && reduceMotion) draw(800);
        });
      });
      io.observe(canvas);
    }

    draw(800);
    if (!reduceMotion) requestAnimationFrame(tick);

    return {
      setShape: function (next) {
        if (next === (state.morphTo || state.shape)) return;
        state.morphTo = next;
        state.morphP = 0;
        if (reduceMotion) draw(800);
      },
      redraw: function () {
        resize();
        draw(performance.now());
      },
    };
  }

  window.KortAscii = { mount: mountAscii };
})();
