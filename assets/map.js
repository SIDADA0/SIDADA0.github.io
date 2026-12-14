// 风格 3（Shopify Editions 蒲公英星簇节点图 + 制图刻度 + 左侧悬浮锚点）
// 视觉统一为风格 1（Kort AI 纯白底 + #3F47C6 深蓝紫字符点阵 + 1px 细线详情抽屉）
(function () {
  var S = window.SITE;
  var CLUSTERS = window.CLUSTERS;
  var PROJECTS = window.PROJECTS;
  var REPOS = window.REPOS;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var ghBtn = document.getElementById("ghProfileBtn");
  if (ghBtn) ghBtn.href = S.github;
  var roleEl = document.getElementById("heroRole");
  if (roleEl) roleEl.textContent = S.name.toUpperCase() + " · " + PROJECTS.length + " PROJECTS · " + REPOS.length + " REPOS";

  // 1. 合并 15 个项目 + 6 个 GitHub 仓库为统一星图节点
  var allItems = PROJECTS.concat(
    REPOS.map(function (r) {
      return {
        id: r.id,
        c: "repo",
        year: r.lang,
        name: r.name,
        client: "FORK · " + r.from,
        line: r.note,
        metric: r.lang,
        metricT: "GitHub 收藏",
        tags: ["Fork 收藏", r.lang],
        url: r.url,
        isRepo: true,
      };
    })
  );

  // 星簇角度与半径：横向舒展、纵向收敛，避开左上角抬头与底部栏
  var clusterConfigs = [
    { ang: -0.26, rx: 225, ry: 154 }, // 01 / NOW 当前主项目
    { ang: 0.46,  rx: 235, ry: 162 }, // 02 / CASES 代表案例
    { ang: 1.28,  rx: 205, ry: 146 }, // 03 / TOOLS 工具与看板
    { ang: 2.26,  rx: 215, ry: 150 }, // 04 / EVENTS 峰会与培训
    { ang: -1.32, rx: 195, ry: 146 }, // 05 / GITHUB GitHub 收藏
  ];
  var clusterNodes = [];
  var leafNodes = [];

  CLUSTERS.forEach(function (cl, idx) {
    var items = allItems.filter(function (p) { return p.c === cl.id; });
    var cfg = clusterConfigs[idx % clusterConfigs.length];
    var cx = Math.cos(cfg.ang) * cfg.rx;
    var cy = Math.sin(cfg.ang) * cfg.ry;
    var cNode = {
      type: "cluster",
      id: cl.id,
      label: cl.label,
      en: cl.en,
      count: items.length,
      angle: cfg.ang,
      bx: cx,
      by: cy,
      x: cx,
      y: cy,
    };
    clusterNodes.push(cNode);

    var spread = Math.min(Math.PI * 0.86, 0.36 * items.length);
    items.forEach(function (item, j) {
      var offset = items.length === 1 ? 0 : (j / (items.length - 1) - 0.5) * spread;
      var leafAng = cfg.ang + offset;
      var spokeX = 96 + (j % 2) * 26 + (item.featured ? 10 : 0);
      var spokeY = 76 + (j % 2) * 22 + (item.featured ? 8 : 0);
      var lx = cx + Math.cos(leafAng) * spokeX;
      var ly = cy + Math.sin(leafAng) * spokeY;
      leafNodes.push({
        type: "leaf",
        cluster: cNode,
        data: item,
        leafAng: leafAng,
        bx: lx,
        by: ly,
        x: lx,
        y: ly,
        phase: idx * 1.7 + j * 0.9,
        r: item.featured ? 5.2 : 3.8,
      });
    });
  });

  // 中心 Kort AI 风格高密度 ASCII 字符光晕场
  var glyphs = [".", "·", ":", "-", "+", "*", "x", "0", "1", "#"];
  var asciiField = [];
  for (var ring = 1; ring <= 9; ring++) {
    var rad = ring * 34;
    var steps = ring * 12;
    for (var s = 0; s < steps; s++) {
      var a = (s / steps) * Math.PI * 2 + ring * 0.21;
      if ((s + ring) % (ring > 6 ? 3 : 2) === 0) continue;
      asciiField.push({
        x: Math.cos(a) * rad * 1.08,
        y: Math.sin(a) * rad * 0.88,
        ch: glyphs[(s * 3 + ring) % glyphs.length],
        alpha: Math.max(0.045, 0.25 - ring * 0.022),
        phase: a * 2 + ring,
      });
    }
  }

  // 2. 状态与 DOM 引用
  var activeCluster = null;
  var selectedLeaf = null;
  var drawerEl = document.getElementById("drawer");
  var drawerTitle = document.getElementById("drawerTitle");
  var drawerBody = document.getElementById("drawerBody");
  var railEl = document.getElementById("rail");
  var mClustersEl = document.getElementById("mClusters");
  var backBtn = document.getElementById("back");

  var canvas = document.getElementById("map");
  var ctx = canvas.getContext("2d");
  var W = window.innerWidth;
  var H = window.innerHeight;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  function isDrawerOpen() {
    return drawerEl.classList.contains("open");
  }

  function baseZoom() {
    if (W < 720) {
      return Math.min(0.68, Math.max(0.46, (W - 24) / 760));
    }
    var availW = W - (isDrawerOpen() ? 420 : 120);
    var zx = availW / 1060;
    var zy = (H - 170) / 670;
    return Math.min(1.06, Math.max(0.66, Math.min(zx, zy)));
  }

  function centerOffsetX() {
    var drawerShift = W >= 900 && isDrawerOpen() ? -165 : 0;
    if (W > 1020) return W * 0.05 + drawerShift;
    if (W > 720) return W * 0.03 + drawerShift;
    return -10;
  }

  function centerOffsetY() {
    if (W < 720) return 32;
    return -10;
  }

  var cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1 };

  function renderNav() {
    railEl.innerHTML = clusterNodes
      .map(function (c) {
        var on = activeCluster === c.id ? " on" : "";
        return (
          '<button type="button" class="' + on + '" data-c="' + c.id + '">' +
          "<i></i><span>" + c.en + "</span><em>" + c.label + "</em><b>[" + c.count + "]</b></button>"
        );
      })
      .join("");

    mClustersEl.innerHTML =
      '<button type="button" class="' + (!activeCluster ? "on" : "") + '" data-c="">全部</button>' +
      clusterNodes
        .map(function (c) {
          var on = activeCluster === c.id ? " on" : "";
          return '<button type="button" class="' + on + '" data-c="' + c.id + '">' + c.label + "</button>";
        })
        .join("");

    backBtn.classList.toggle("show", Boolean(activeCluster) || Math.abs(cam.tz - baseZoom()) > 0.16);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    if (!activeCluster) cam.tz = baseZoom();
  }
  resize();
  cam.z = cam.tz = baseZoom();
  window.addEventListener("resize", resize);

  // 3. 右侧 Kort AI 细线抽屉（节点详情 + 全量分类目录）
  function openLeafDrawer(leaf) {
    selectedLeaf = leaf;
    activeCluster = leaf.cluster.id;
    drawerEl.classList.add("open");
    document.body.classList.add("drawer-open");

    // 相机平滑聚焦该星簇
    cam.tx = -leaf.cluster.bx * 0.92;
    cam.ty = -leaf.cluster.by * 0.92;
    cam.tz = baseZoom() * (W < 720 ? 1.45 : 1.48);
    hideHoverCard();
    renderNav();

    var d = leaf.data;
    drawerTitle.textContent = leaf.cluster.en + " · " + leaf.cluster.label;
    var tagsHtml = (d.tags || []).map(function (t) { return "<span>" + t + "</span>"; }).join("");
    var primaryLink = "";
    if (d.url) {
      primaryLink =
        '<a class="btn-black" href="' + d.url + '" target="_blank" rel="noopener">' +
        (d.isRepo ? "↗ 打开 GitHub 仓库" : "↗ 打开在线演示") + "</a>";
    }
    var summary = d.name + "｜" + d.metric + " " + (d.metricT || "") + " — " + d.line;

    // 同星簇兄弟节点列表，方便连续点按切换
    var siblings = leafNodes.filter(function (n) { return n.cluster.id === leaf.cluster.id; });
    var sibHtml = siblings
      .map(function (s) {
        var on = s === leaf ? " on" : "";
        return (
          '<button type="button" class="d-item' + on + '" data-leaf="' + s.data.id + '">' +
          "<em>" + s.data.name + "</em><b>" + s.data.metric + "</b></button>"
        );
      })
      .join("");

    drawerBody.innerHTML =
      '<div class="d-detail">' +
      '<span class="tag">' + (d.client || d.year || "PROJECT") + "</span>" +
      "<h2>" + d.name + "</h2>" +
      '<p class="d-line">' + d.line + "</p>" +
      '<div class="d-metric-box">' +
      "<div><strong>" + d.metric + "</strong><span>" + (d.metricT || "") + "</span></div>" +
      '<div class="seg-bars"><i class="b"></i><i class="b"></i><i class="b"></i><i class="b"></i><i class="b"></i><i class="b"></i><i class="b"></i><i></i></div>' +
      "</div>" +
      (tagsHtml ? '<div class="d-tags">' + tagsHtml + "</div>" : "") +
      '<div class="d-actions">' +
      primaryLink +
      '<button type="button" class="btn-soft" id="dCopyBtn">⎘ 复制摘要</button>' +
      "</div>" +
      "</div>" +
      '<div class="d-list-group">' +
      '<span class="tag">同簇节点 (' + siblings.length + ")</span>" +
      '<div class="d-list">' + sibHtml + "</div>" +
      "</div>";

    var cpBtn = document.getElementById("dCopyBtn");
    if (cpBtn) {
      cpBtn.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(summary).then(function () {
            cpBtn.textContent = "✓ 已复制";
            setTimeout(function () { cpBtn.textContent = "⎘ 复制摘要"; }, 1600);
          });
        }
      });
    }
  }

  function openFullIndexDrawer(filterCid) {
    drawerEl.classList.add("open");
    document.body.classList.add("drawer-open");
    drawerTitle.textContent = "ALL PROJECTS & GITHUB [21]";
    var groups = filterCid
      ? clusterNodes.filter(function (c) { return c.id === filterCid; })
      : clusterNodes;

    drawerBody.innerHTML = groups
      .map(function (c) {
        var leaves = leafNodes.filter(function (n) { return n.cluster.id === c.id; });
        return (
          '<div class="d-list-group">' +
          '<span class="tag">' + c.en + " · " + c.label + " (" + leaves.length + ")</span>" +
          '<div class="d-list">' +
          leaves
            .map(function (ln) {
              var on = selectedLeaf === ln ? " on" : "";
              return (
                '<button type="button" class="d-item' + on + '" data-leaf="' + ln.data.id + '">' +
                "<em>" + ln.data.name + "</em><b>" + ln.data.metric + "</b></button>"
              );
            })
            .join("") +
          "</div></div>"
        );
      })
      .join("");

    if (!activeCluster) cam.tz = baseZoom();
  }

  function closeDrawer() {
    drawerEl.classList.remove("open");
    document.body.classList.remove("drawer-open");
    selectedLeaf = null;
    if (!activeCluster) cam.tz = baseZoom();
  }

  document.getElementById("drawerClose").addEventListener("click", closeDrawer);
  document.getElementById("openIndexBtn").addEventListener("click", function () {
    if (isDrawerOpen() && !selectedLeaf) closeDrawer();
    else {
      selectedLeaf = null;
      openFullIndexDrawer(null);
    }
  });

  drawerBody.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-leaf]");
    if (!btn) return;
    var id = btn.getAttribute("data-leaf");
    var target = leafNodes.find(function (n) { return n.data.id === id; });
    if (target) openLeafDrawer(target);
  });

  function focusCluster(cid, openList) {
    if (!cid) {
      resetView();
      return;
    }
    var target = clusterNodes.find(function (c) { return c.id === cid; });
    if (!target) return;
    activeCluster = cid;
    selectedLeaf = null;
    if (openList) openFullIndexDrawer(cid);
    cam.tx = -target.bx * 0.92;
    cam.ty = -target.by * 0.92;
    cam.tz = baseZoom() * (W < 720 ? 1.48 : 1.52);
    hideHoverCard();
    renderNav();
  }

  function resetView() {
    activeCluster = null;
    selectedLeaf = null;
    closeDrawer();
    cam.tx = 0;
    cam.ty = 0;
    cam.tz = baseZoom();
    hideHoverCard();
    renderNav();
  }

  railEl.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-c]");
    if (!btn) return;
    var cid = btn.getAttribute("data-c");
    if (activeCluster === cid && !selectedLeaf) resetView();
    else focusCluster(cid, cid === "repo");
  });

  mClustersEl.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-c]");
    if (!btn) return;
    var cid = btn.getAttribute("data-c");
    if (!cid) resetView();
    else focusCluster(cid, cid === "repo");
  });

  backBtn.addEventListener("click", resetView);
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (isDrawerOpen()) closeDrawer();
      else resetView();
    }
  });

  renderNav();

  // 支持 URL Hash 深链定位（如 projects.html#repos 或 projects.html#ai-office）
  function applyHash() {
    var h = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    if (!h) return;
    if (h === "repos" || h === "repo") {
      focusCluster("repo", true);
      return;
    }
    var found = leafNodes.find(function (n) { return n.data.id === h; });
    if (found) openLeafDrawer(found);
  }
  window.addEventListener("hashchange", applyHash);
  applyHash();

  // 4. 坐标变换与悬停检测
  function toScreen(wx, wy) {
    var cx = W * 0.5 + centerOffsetX();
    var cy = H * 0.5 + centerOffsetY();
    return { x: cx + (wx + cam.x) * cam.z, y: cy + (wy + cam.y) * cam.z };
  }

  function toWorld(sx, sy) {
    var cx = W * 0.5 + centerOffsetX();
    var cy = H * 0.5 + centerOffsetY();
    return { x: (sx - cx) / cam.z - cam.x, y: (sy - cy) / cam.z - cam.y };
  }

  var cardEl = document.getElementById("card");
  var hovered = null;

  function showHoverCard(leaf, sx, sy) {
    var d = leaf.data;
    var tagLine = (d.client ? d.client + " · " : "") + d.year;
    cardEl.innerHTML =
      '<span class="tag">' + tagLine + "</span>" +
      "<h3>" + d.name + "</h3>" +
      "<p>" + d.line + "</p>" +
      '<div class="m"><div><strong>' + d.metric + "</strong><span>" + (d.metricT || "") + "</span></div>" +
      '<span class="go">' + (d.isRepo ? "点击看仓库 →" : "点击展开 →") + "</span></div>";
    cardEl.classList.add("show");

    var cw = 264;
    var ch = cardEl.offsetHeight || 156;
    var maxRight = (isDrawerOpen() && W >= 720 ? W - 376 : W - 16);
    var left = sx + 16;
    var top = sy - ch * 0.5;
    if (left + cw > maxRight) left = sx - cw - 16;
    if (left < 16) left = 16;
    if (top < 64) top = 64;
    if (top + ch > H - 76) top = H - 76 - ch;
    cardEl.style.left = Math.round(left) + "px";
    cardEl.style.top = Math.round(top) + "px";
  }

  function hideHoverCard() {
    hovered = null;
    cardEl.classList.remove("show");
  }

  function hitTest(sx, sy) {
    var w = toWorld(sx, sy);
    var best = null;
    var bestD = 22 / cam.z;
    for (var i = 0; i < leafNodes.length; i++) {
      var n = leafNodes[i];
      var d = Math.hypot(w.x - n.x, w.y - n.y);
      if (d < bestD) { bestD = d; best = n; }
    }
    if (best) return best;
    var cRadius = 26 / cam.z;
    for (var j = 0; j < clusterNodes.length; j++) {
      var cn = clusterNodes[j];
      var cd = Math.hypot(w.x - cn.x, w.y - cn.y);
      if (cd < cRadius) return cn;
    }
    return null;
  }

  var drag = { down: false, moved: false, sx: 0, sy: 0, cx: 0, cy: 0 };

  canvas.addEventListener("pointerdown", function (e) {
    drag.down = true;
    drag.moved = false;
    drag.sx = e.clientX;
    drag.sy = e.clientY;
    drag.cx = cam.tx;
    drag.cy = cam.ty;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", function (e) {
    if (drag.down) {
      var dx = e.clientX - drag.sx;
      var dy = e.clientY - drag.sy;
      if (Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        canvas.classList.add("drag");
        cam.tx = drag.cx + dx / cam.z;
        cam.ty = drag.cy + dy / cam.z;
        backBtn.classList.add("show");
      }
      return;
    }
    if (e.pointerType === "touch") return;

    var hit = hitTest(e.clientX, e.clientY);
    canvas.classList.toggle("hot", Boolean(hit));
    if (hit && hit.type === "leaf") {
      hovered = hit;
      var sp = toScreen(hit.x, hit.y);
      showHoverCard(hit, sp.x, sp.y);
    } else {
      hovered = hit;
      cardEl.classList.remove("show");
    }
  });

  canvas.addEventListener("pointerup", function (e) {
    canvas.classList.remove("drag");
    var wasMoved = drag.moved;
    drag.down = false;
    if (wasMoved) return;

    var hit = hitTest(e.clientX, e.clientY);
    if (!hit) {
      if (isDrawerOpen()) closeDrawer();
      else if (activeCluster) resetView();
      return;
    }
    if (hit.type === "cluster") {
      focusCluster(hit.id, hit.id === "repo");
      return;
    }
    if (hit.type === "leaf") {
      openLeafDrawer(hit);
    }
  });

  canvas.addEventListener(
    "wheel",
    function (e) {
      e.preventDefault();
      var factor = e.deltaY > 0 ? 0.92 : 1.09;
      cam.tz = Math.min(2.3, Math.max(0.45, cam.tz * factor));
      renderNav();
    },
    { passive: false }
  );

  // 5. 绘制循环（Shopify 建筑刻度尺 + Kort AI 纯白深蓝紫字符星图）
  var INDIGO = "#3F47C6";
  var INK = "#111111";
  var MUTE = "#6B7280";

  function drawDraftingTicks() {
    ctx.save();
    ctx.font = '10px ui-monospace, "SF Mono", Menlo, monospace';
    ctx.fillStyle = "rgba(107,114,128,0.45)";
    ctx.strokeStyle = "rgba(17,17,17,0.08)";
    ctx.lineWidth = 1;

    var rightEdge = isDrawerOpen() && W >= 720 ? W - 360 : W;
    for (var x = 120; x < rightEdge - 40; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, 52);
      ctx.lineTo(x, 59);
      ctx.stroke();
      if (W > 720) ctx.fillText(String(x).padStart(4, "0"), x + 4, 62);
    }
    if (W > 720) {
      for (var y = 140; y < H - 80; y += 120) {
        ctx.beginPath();
        ctx.moveTo(rightEdge - 8, y);
        ctx.lineTo(rightEdge, y);
        ctx.stroke();
        ctx.fillText("y=" + y, rightEdge - 44, y + 3);
      }
    }
    ctx.restore();
  }

  function resolveLabels(candidates) {
    var minGap = 16;
    ["left", "right"].forEach(function (side) {
      var list = candidates.filter(function (c) { return c.side === side; });
      list.sort(function (a, b) { return a.ly - b.ly; });
      for (var pass = 0; pass < 3; pass++) {
        for (var i = 0; i < list.length; i++) {
          for (var j = i + 1; j < list.length; j++) {
            var a = list[i];
            var b = list[j];
            if (Math.abs(a.lx - b.lx) > 155) continue;
            var dy = b.ly - a.ly;
            if (dy < minGap) {
              var push = (minGap - dy) * 0.52;
              a.ly -= push;
              b.ly += push;
            }
          }
        }
      }
    });
  }

  function frame(now) {
    var t = reduceMotion ? 0 : now * 0.001;
    var ease = reduceMotion ? 1 : 0.12;
    cam.x += (cam.tx - cam.x) * ease;
    cam.y += (cam.ty - cam.y) * ease;
    cam.z += (cam.tz - cam.z) * ease;

    leafNodes.forEach(function (n) {
      if (reduceMotion) {
        n.x = n.bx; n.y = n.by;
      } else {
        n.x = n.bx + Math.cos(t * 0.7 + n.phase) * 1.6;
        n.y = n.by + Math.sin(t * 0.65 + n.phase) * 1.6;
      }
    });

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    drawDraftingTicks();

    var origin = toScreen(0, 0);

    // A. 中心 ASCII 疏密字符环
    ctx.save();
    ctx.font = Math.max(8, Math.round(9.5 * cam.z)) + 'px ui-monospace, "SF Mono", Menlo, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (var i = 0; i < asciiField.length; i++) {
      var g = asciiField[i];
      var rot = reduceMotion ? 0 : t * 0.03;
      var rx = g.x * Math.cos(rot) - g.y * Math.sin(rot);
      var ry = g.x * Math.sin(rot) + g.y * Math.cos(rot);
      var gp = toScreen(rx, ry);
      if (gp.x < -20 || gp.x > W + 20 || gp.y < 52 || gp.y > H - 52) continue;
      var shimmer = reduceMotion ? 1 : 0.75 + 0.25 * Math.sin(t * 1.4 + g.phase);
      ctx.fillStyle = "rgba(63, 71, 198, " + (g.alpha * shimmer).toFixed(3) + ")";
      ctx.fillText(g.ch, gp.x, gp.y);
    }
    ctx.restore();

    // B. 中心 -> 星簇虚线主干
    clusterNodes.forEach(function (cn) {
      var cp = toScreen(cn.x, cn.y);
      var dim = activeCluster && activeCluster !== cn.id;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(cp.x, cp.y);
      ctx.strokeStyle = dim ? "rgba(63,71,198,0.08)" : "rgba(63,71,198,0.28)";
      ctx.lineWidth = activeCluster === cn.id ? 1.4 : 1;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // C. 星簇 -> 项目/GitHub 蒲公英放射线
    leafNodes.forEach(function (ln) {
      var cp = toScreen(ln.cluster.x, ln.cluster.y);
      var lp = toScreen(ln.x, ln.y);
      var isHot = hovered === ln || selectedLeaf === ln;
      var dim = activeCluster && activeCluster !== ln.cluster.id;
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y);
      ctx.lineTo(lp.x, lp.y);
      if (isHot) {
        ctx.strokeStyle = INDIGO;
        ctx.lineWidth = 1.7;
      } else if (dim) {
        ctx.strokeStyle = "rgba(17,17,17,0.05)";
        ctx.lineWidth = 0.8;
      } else {
        ctx.strokeStyle = "rgba(63,71,198,0.34)";
        ctx.lineWidth = 1;
      }
      ctx.stroke();
    });

    // D. 项目与 GitHub 节点 + 标签防碰撞
    var isMobile = W < 720;
    var showAllLabels = (!isMobile && cam.z >= 0.65) || Boolean(activeCluster);
    var labelQueue = [];

    leafNodes.forEach(function (ln) {
      var lp = toScreen(ln.x, ln.y);
      var isHot = hovered === ln || selectedLeaf === ln;
      var dim = activeCluster && activeCluster !== ln.cluster.id;

      ctx.save();
      ctx.globalAlpha = dim ? 0.14 : 1;

      if (isHot) {
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, 13, 0, Math.PI * 2);
        ctx.strokeStyle = INDIGO;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      var r = (isHot ? ln.r + 1.8 : ln.r) * Math.min(1.22, Math.max(0.82, cam.z));
      ctx.fillStyle = isHot ? INDIGO : ln.data.isRepo ? "#FFFFFF" : INDIGO;
      ctx.strokeStyle = INDIGO;
      ctx.lineWidth = 1.4;

      if (ln.data.featured) {
        ctx.fillRect(lp.x - r, lp.y - r, r * 2, r * 2);
      } else {
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, r, 0, Math.PI * 2);
        ctx.fill();
        if (ln.data.isRepo) ctx.stroke();
      }
      ctx.restore();

      var shouldLabel = isHot || (showAllLabels && !dim) || (!isMobile && ln.data.featured && !dim);
      if (shouldLabel) {
        var onRight = Math.cos(ln.leafAng) >= -0.05;
        labelQueue.push({
          ln: ln,
          side: onRight ? "right" : "left",
          lx: lp.x + (onRight ? r + 7 : -r - 7),
          ly: lp.y,
          isHot: isHot,
        });
      }
    });

    resolveLabels(labelQueue);

    var bottomSafeY = isMobile ? H - 104 : H - 66;
    labelQueue.forEach(function (item) {
      if (item.ly < 62 || item.ly > bottomSafeY) return;
      ctx.save();
      ctx.font =
        (item.isHot ? "500 " : "400 ") +
        Math.round(Math.min(12.5, Math.max(10.5, 11.5 * cam.z))) +
        'px "PingFang SC", -apple-system, sans-serif';
      ctx.fillStyle = item.isHot ? INDIGO : INK;
      ctx.textAlign = item.side === "right" ? "left" : "right";
      ctx.textBaseline = "middle";
      var label = item.ln.data.name;
      if (isMobile && label.length > 10) label = label.slice(0, 10) + "…";
      ctx.fillText(label, item.lx, item.ly);
      ctx.restore();
    });

    // E. 5 大星簇枢纽方块
    clusterNodes.forEach(function (cn) {
      var cp = toScreen(cn.x, cn.y);
      var isHot = hovered === cn || activeCluster === cn.id;
      var dim = activeCluster && activeCluster !== cn.id;

      ctx.save();
      ctx.globalAlpha = dim ? 0.16 : 1;

      ctx.fillStyle = isHot ? INDIGO : "#FFFFFF";
      ctx.strokeStyle = INDIGO;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.rect(cp.x - 6, cp.y - 6, 12, 12);
      ctx.fill();
      ctx.stroke();

      if (!isHot) {
        ctx.fillStyle = INDIGO;
        ctx.fillRect(cp.x - 2, cp.y - 2, 4, 4);
      }

      ctx.font = '10px ui-monospace, "SF Mono", Menlo, monospace';
      ctx.fillStyle = MUTE;
      ctx.textAlign = "center";
      ctx.fillText(cn.en, cp.x, cp.y - 15);

      ctx.font = '500 12px "PingFang SC", -apple-system, sans-serif';
      ctx.fillStyle = isHot ? INDIGO : INK;
      ctx.fillText(cn.label, cp.x, cp.y + 18);
      ctx.restore();
    });

    // F. 中心引力核 Sydd HUB
    ctx.save();
    ctx.globalAlpha = activeCluster ? 0.28 : 1;
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 25, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 30, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(63,71,198,0.32)";
    ctx.setLineDash([2, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '400 15px "Iowan Old Style", "Times New Roman", Times, serif';
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Sydd", origin.x, origin.y - 2);

    ctx.font = '9px ui-monospace, "SF Mono", Menlo, monospace';
    ctx.fillStyle = INDIGO;
    ctx.fillText("HUB", origin.x, origin.y + 11);
    ctx.restore();

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
  if (reduceMotion) {
    ["pointermove", "pointerup", "wheel", "resize", "hashchange"].forEach(function (ev) {
      window.addEventListener(ev, function () { requestAnimationFrame(frame); });
    });
    document.addEventListener("click", function () { requestAnimationFrame(frame); });
  }
})();
