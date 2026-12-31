'use strict';
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RICH_ALLOW = new Set(['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'code', 'span', 'table', 'thead', 'tbody', 'tr', 'th', 'td']);
function cleanRichClient(raw) {
  let s = String(raw == null ? '' : raw).trim();
  if (!s) return '';
  s = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<\s*(script|style|iframe|object|embed|svg)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  return s.replace(/<\/?([a-zA-Z0-9]+)(\s[^>]*)?>/g, (m, tag, attrs) => {
    let t = tag.toLowerCase();
    const close = m.startsWith('</');
    if (t === 'div') t = 'p';
    if (t === 'font') t = 'span';
    if (!RICH_ALLOW.has(t)) return '';
    if (t === 'br') return '<br>';
    if (close) return '</' + t + '>';
    let st = '';
    if (attrs) {
      const cm = attrs.match(/(?:style\s*=\s*["'][^"']*?\bcolor\s*:\s*|\bcolor\s*=\s*["'])(#[0-9a-f]{3,6}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))/i);
      if (cm) st += 'color:' + cm[1] + ';';
      if (t === 'p' || t === 'h3' || t === 'h4' || t === 'td' || t === 'th') {
        const am = attrs.match(/(?:text-align\s*:\s*|\balign\s*=\s*["'])(left|center|right)/i);
        if (am) st += 'text-align:' + am[1].toLowerCase() + ';';
      }
    }
    return '<' + t + (st ? ' style="' + st + '"' : '') + '>';
  });
}
function richPlain(raw) {
  return String(raw == null ? '' : raw).replace(/<!--[\s\S]*?-->/g, '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|li|h[34]|blockquote|tr|td|th)>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
}
function renderRich(raw) {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return '';
  if (/<(p|br|b|strong|i|em|u|h[34]|ul|ol|li|blockquote|code|div|span|font|table)\b/i.test(s)) return '<div class="rich-view">' + cleanRichClient(s) + '</div>';
  return '<p>' + esc(s).replace(/\n/g, '<br>') + '</p>';
}
const state = { works: [], total: 0, page: 1, limit: 12, settings: { title: '', votingOpen: true, groups: [] }, sort: 'hot', q: '', myWorks: [], myWorksTab: '', adminTab: 'review', adminWorks: [], demoCount: 0, adminUsers: [], snapshots: [], userQ: '', userRole: 'all', auditCat: 'all', auditQ: '', fields: { depts: [], people: [] }, editField: null, fieldQ: { dept: '', person: '' }, fieldPage: { dept: 1, person: 1 }, adminSort: 'hot', adminSettings: null, sel: { review: new Set(), works: new Set(), users: new Set(), dept: new Set(), person: new Set() }, me: null, mustChange: false, votedToday: [], remaining: 3, authTab: 'login' };

const api = demoApi;
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }
function needLogin() { localStorage.setItem('lh_return', location.hash || '#/'); location.hash = '#/login'; }
function afterRender() {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: .12 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  } else document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = Number(el.dataset.count); const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  document.querySelectorAll('img[data-ph]').forEach(img => {
    img.addEventListener('error', () => {
      const ph = document.createElement('div');
      ph.className = img.dataset.ph + ' ' + (img.dataset.tone || 'tone-0');
      ph.innerHTML = coverPhInner({ code: img.dataset.code || '', title: img.dataset.title || '', group: img.dataset.group || '' });
      img.replaceWith(ph);
    }, { once: true });
  });
  document.querySelectorAll('img[data-rank-ph]').forEach(img => {
    img.addEventListener('error', () => {
      const box = img.parentElement;
      if (!box) return;
      box.className = 'rank-cover ' + (img.dataset.tone || 'tone-0');
      box.innerHTML = '<span class="rank-cover-ico">' + sceneIconSvg(img.dataset.title || '') + '</span><span class="cover-code">' + esc(img.dataset.code || '') + '</span>';
    }, { once: true });
  });
}
function coverTone(w) {
  const s = String((w && (w.group || w.team || w.code)) || '');
  const m = s.match(/\d+/);
  const n = m ? Number(m[0]) : s.length;
  return 'tone-' + (n % 3);
}
function sceneIconSvg(text) {
  const t = String(text || '');
  let paths = '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>';
  if (/报价|预算|报销|工资|计件|经营|激励/.test(t)) {
    paths = '<path d="M4 19h16"/><rect x="6" y="11" width="3" height="8" rx="1"/><rect x="11" y="7" width="3" height="12" rx="1"/><rect x="16" y="4" width="3" height="15" rx="1"/>';
  } else if (/刀模|二维码|扫码|拼版|纸张/.test(t)) {
    paths = '<rect x="4" y="4" width="6" height="6" rx="1.2"/><rect x="14" y="4" width="6" height="6" rx="1.2"/><rect x="4" y="14" width="6" height="6" rx="1.2"/><path d="M14 14h2.5v2.5H14zM18.5 14H20v6h-6v-1.5"/>';
  } else if (/知识库|模板|模版|SOP|打样|资料|工艺|材料|BOM/.test(t)) {
    paths = '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H12v16H6.5A2.5 2.5 0 0 1 4 17.5v-11z"/><path d="M20 6.5A2.5 2.5 0 0 0 17.5 4H12v16h5.5a2.5 2.5 0 0 0 2.5-2.5v-11z"/>';
  } else if (/人事|人才|招聘|面试|考核|行政/.test(t)) {
    paths = '<circle cx="9.5" cy="8.5" r="3"/><path d="M4 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.2"/><path d="M16.5 14.2A4.2 4.2 0 0 1 21 18.5"/>';
  } else if (/排程|物料|交期|库存|出货/.test(t)) {
    paths = '<path d="M12 3l8 4v10l-8 4-8-4V7l8-4z"/><path d="M12 11l8-4M12 11v10M12 11L4 7M8 5l8 4"/>';
  } else if (/变更|协同|审批|流程/.test(t)) {
    paths = '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8.5 6h7M7.2 8.2L10.8 15.8M16.8 8.2L13.2 15.8"/>';
  } else if (/MCP|系统|运维|预警|看板/.test(t)) {
    paths = '<rect x="5" y="5" width="14" height="14" rx="2.5"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>';
  } else if (/品质|良率|异常|审核|复盘|全检/.test(t)) {
    paths = '<path d="M12 3l7 3v5.5c0 4.6-3 8.1-7 9.5-4-1.4-7-4.9-7-9.5V6l7-3z"/><path d="M9 12l2 2 4.2-4.2"/>';
  }
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
}
function coverPhInner(w) {
  const grp = w.team || w.group || '';
  const tag = [w.code, grp].filter(Boolean).join(' · ');
  return '<div class="cover-emblem" aria-hidden="true">' + sceneIconSvg(w.title || w.scene || '') + '</div>' +
    (tag ? '<span class="cover-scene-tag">' + esc(tag) + '</span>' : '');
}
function coverHtml(w, big) {
  const src = w.cover || '';
  const tone = coverTone(w);
  const grp = w.team || w.group || '';
  if (big) {
    return src
      ? '<img class="detail-cover" data-ph="detail-cover-ph" data-tone="' + tone + '" data-code="' + esc(w.code) + '" data-title="' + esc(w.title) + '" data-group="' + esc(grp) + '" src="' + esc(src) + '" alt="' + esc(w.title) + '">'
      : '<div class="detail-cover-ph ' + tone + '">' + coverPhInner(w) + '</div>';
  }
  if (src) {
    return '<div class="cover has-img"><img data-ph="cover-ph" data-tone="' + tone + '" data-code="' + esc(w.code) + '" data-title="' + esc(w.title) + '" data-group="' + esc(grp) + '" src="' + esc(src) + '" alt="' + esc(w.title) + '" loading="lazy"><span class="cover-code">' + esc(w.code) + '</span></div>';
  }
  return '<div class="cover ' + tone + '">' + coverPhInner(w) + '</div>';
}
function likeBtn(w, block) {
  const cls = 'btn' + (w.liked ? ' liked' : '') + (block ? ' btn-block' : '') + ' btn-primary';
  const label = w.liked ? '已投今日 · 点击撤回' : '点赞';
  const dis = (!state.settings.votingOpen || (!w.liked && state.me && state.remaining <= 0)) ? ' disabled' : '';
  return '<button class="' + cls + '" data-act="like" data-id="' + w.id + '"' + dis + '>' + label + '</button>';
}
function otherMembers(w) {
  const lead = String((w && w.leader) || '').trim();
  const seen = new Set(lead ? [lead] : []);
  const out = [];
  (w && w.members ? w.members : []).forEach(m => {
    const s = String(m || '').trim();
    if (s && !seen.has(s)) { seen.add(s); out.push(s); }
  });
  return out;
}
function teamPeopleText(w) {
  const lead = String((w && w.leader) || '').trim();
  const others = otherMembers(w);
  const parts = [];
  if (lead) parts.push('负责人：' + lead);
  if (others.length) parts.push('成员：' + others.join('、'));
  return parts.join(' · ');
}
function cardHtml(w, rank, i) {
  const medalIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M8.5 13.5L7 21l5-2.5L17 21l-1.5-7.5"/></svg>';
  const rk = rank ? '<span class="rank-badge">' + medalIco + (w.tied ? '并列' : '') + '第 ' + rank + ' 名</span>' : '';
  const demo = w.demo ? '<span class="demo-tag">演示</span>' : '';
  const fin = w.finalist ? '<span class="fin-tag">晋级</span>' : '';
  const sumText = richPlain(w.summary || w.desc || '');
  const showSum = sumText && sumText !== (w.title || '').trim();
  return '<article class="work-card" data-rank="' + (rank || 0) + '" style="animation-delay:' + ((i || 0) * 0.05) + 's">' +
    '<div style="position:relative">' + coverHtml(w) + rk + demo + fin + '</div>' +
    '<div class="card-body"><h3 class="work-title">' + esc(w.title) + '</h3>' +
    '<div class="meta">' + esc(w.team || w.group) + (w.company ? ' · ' + esc(w.company) : '') + '</div>' +
    (teamPeopleText(w) ? '<div class="meta meta-people" title="' + esc(teamPeopleText(w)) + '">' + esc(teamPeopleText(w)) + '</div>' : '<div class="meta meta-people"></div>') +
    (showSum ? '<p class="summary">' + esc(sumText) + '</p>' : '<div class="summary-spacer"></div>') +
    '<div class="card-stats"><div class="vote-count"><strong data-count="' + w.likes + '">0</strong><span>有效赞</span></div>' +
    '<div class="actions">' + likeBtn(w) + '<button class="btn" data-act="open" data-id="' + w.id + '">详情</button></div></div></div></article>';
}
function pagerHtml() {
  const pages = Math.max(1, Math.ceil(state.total / state.limit));
  if (pages <= 1) return '';
  return '<div class="pager"><button class="btn btn-sm" data-act="page" data-v="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + '>上一页</button>' +
    '<span class="info">第 ' + state.page + ' / ' + pages + ' 页 · 共 ' + state.total + ' 个作品</span>' +
    '<button class="btn btn-sm" data-act="page" data-v="' + (state.page + 1) + '"' + (state.page >= pages ? ' disabled' : '') + '>下一页</button></div>';
}
async function loadWorks() {
  const d = await api('/api/works?page=' + state.page + '&limit=' + state.limit + '&sort=' + encodeURIComponent(state.sort));
  state.works = d.works; state.total = d.total;
}
function rankRow(w, rank, i) {
  const tone = coverTone(w);
  const thumb = w.cover
    ? '<img data-rank-ph="1" data-tone="' + tone + '" data-code="' + esc(w.code) + '" data-title="' + esc(w.title) + '" src="' + esc(w.cover) + '" alt="" loading="lazy">'
    : '<span class="rank-cover-ico">' + sceneIconSvg(w.title || '') + '</span><span class="cover-code">' + esc(w.code) + '</span>';
  return '<div class="rank-row reveal" style="animation-delay:' + ((i || 0) * 0.03) + 's">' +
    '<span class="rank-no' + (rank && rank <= 3 ? ' top' : '') + '">' + (rank ? (w.tied ? '<small class="rank-tied">并列</small>' : '') + String(rank).padStart(2, '0') : '<span class="rank-code-pill">' + esc(w.code) + '</span>') + '</span>' +
    '<div class="rank-cover ' + (w.cover ? 'has-img' : tone) + '">' + thumb + '</div>' +
    '<div class="rank-info"><div class="rank-title"><a href="#/work/' + w.id + '">' + esc(w.title) + '</a>' + (w.demo ? '<span class="badge">演示</span>' : '') + (w.finalist ? '<span class="badge green">晋级</span>' : '') + '</div>' +
    '<div class="meta">' + esc(w.team || w.group) + (teamPeopleText(w) ? ' · ' + esc(teamPeopleText(w)) : '') + '</div></div>' +
    '<div class="vote-count"><strong data-count="' + w.likes + '">0</strong><span>有效赞</span></div>' +
    '<div class="actions">' + likeBtn(w) + '<button class="btn" data-act="open" data-id="' + w.id + '">详情</button></div></div>';
}
function podiumCard(w, rank, i) {
  const val = richPlain(w.value || '');
  const base = richPlain(w.summary || w.desc || '');
  const hasVal = val && val !== base;
  const hasLink = /^https?:\/\//.test(w.link || '');
  const extra = (hasVal || hasLink)
    ? '<div class="podium-extra">' + (hasVal ? '<p>' + esc(val) + '</p>' : '') + (hasLink ? '<a class="btn btn-sm" href="' + esc(w.link) + '" target="_blank" rel="noopener noreferrer">打开作品 ↗</a>' : '') + '</div>'
    : '';
  return cardHtml(w, rank, i).replace(/<\/article>$/, extra + '</article>');
}
function viewHome() {
  const totalLikes = state.works.reduce((a, w) => a + w.likes, 0);
  const open = state.settings.votingOpen;
  const showPodium = state.sort === 'hot' && !state.q.trim() && state.page === 1 && state.works.length > 0;
  const top = showPodium ? state.works.slice(0, 3) : [];
  const rest = showPodium ? state.works.slice(3) : state.works;
  const pc = top.length === 2 ? ' podium-2' : top.length === 1 ? ' podium-1' : '';
  app.innerHTML =
    '<section class="hero"><div><div class="kicker">' + esc(state.settings.title || 'AI 大赛作品评比') + '</div>' +
    '<h1>为你认为真正解决问题<br>的作品投票</h1>' +
    '<p class="hero-copy">浏览作品，查看参赛团队如何用千问办公完成真实任务。</p>' +
    '</div>' +
    (rulesOn() ? '<a class="btn hero-cta" href="#/rules">查看投票规则</a>' : '') + '</section>' +
    '<div class="status-strip' + (open ? '' : ' closed') + '"><span class="status-main"><span class="status-dot"></span>' + (open ? '点赞进行中' : '点赞未开放/已结束') + (state.me ? ' · 已登录 ' + esc(state.me.name) + ' · 今日剩余 ' + state.remaining + ' 票' : ' · 登录后可点赞') + '</span>' +
    '<span class="status-sub"><b data-count="' + state.total + '">0</b> 个作品 · 本页 <b data-count="' + totalLikes + '">0</b> 赞</span></div>' +
    '<div class="band"><div class="section-head"><h2>作品热度榜</h2><span>前 3 名展开 · 其余按热度排列 · 同票并列（先达成者优先）</span></div>' +
    '<div class="find-row">' +
    '<div class="search-box"><input id="q" type="search" placeholder="搜索作品名称" value="' + esc(state.q) + '" aria-label="搜索作品"></div>' +
    '<div class="sort-tabs"><button data-act="sort" data-v="hot" class="' + (state.sort === 'hot' ? 'active' : '') + '">票数</button>' +
    '<button data-act="sort" data-v="new" class="' + (state.sort === 'new' ? 'active' : '') + '">最新</button>' +
    '<button data-act="refresh" class="refresh-btn">刷新票数</button></div></div></div>' +
    (top.length ? '<div class="podium' + pc + '" id="podium">' + top.map((w, i) => podiumCard(w, w.rank, i)).join('') + '</div>' : '') +
    '<div class="rank-list" id="worksBody">' + (rest.length ? rest.map((w, i) => rankRow(w, state.sort === 'hot' && !state.q.trim() ? w.rank : 0, i)).join('') : (top.length ? '' : '<div class="empty">暂无作品。' + (canSubmitNow() ? '<a class="btn btn-primary" href="#/submit" style="margin-left:10px">＋ 申报作品</a>' : '') + '</div>')) + '</div>' + pagerHtml() +
    '<section class="home-activities"><div class="pill-head"><h2>千问办公学习资源</h2><span>RESOURCES</span></div>' +
    '<div class="act-grid">' +
    '<a class="act-cell" href="https://learn.qwenwork.host/docs/getting-started/intro.html" target="_blank" rel="noopener noreferrer"><h3>文档知识库</h3><span class="btn act-btn">查看文档 ↗</span></a>' +
    '<a class="act-cell" href="https://usecase.qwenwork.host" target="_blank" rel="noopener noreferrer"><h3>官方案例库</h3><span class="btn act-btn">查看案例 ↗</span></a>' +
    '<div class="act-cell act-wide"><div><div class="kicker en">COURSE CONTENT</div><h3>课程内容</h3><p>岗位提效课、直播回放与 One Page 速览，边学边完成作品。</p></div>' +
    '<a class="btn act-btn" href="https://learn.qwenwork.host/courses/" target="_blank" rel="noopener noreferrer">查看全部课程 ↗</a></div>' +
    '</div></section>';
  const qi = $('#q');
  qi.addEventListener('input', () => { state.q = qi.value; clientFilter(); });
  afterRender();
}
function clientFilter() {
  const q = state.q.trim().toLowerCase();
  const list = q ? state.works.filter(w => [w.title, w.team, w.group, w.dept, w.leader, w.company, (w.members || []).join(' ')].join(' ').toLowerCase().includes(q)) : state.works;
  const pod = $('#podium');
  const showPodium = state.sort === 'hot' && !q && state.page === 1;
  if (pod) pod.style.display = showPodium ? '' : 'none';
  const rest = showPodium && pod ? list.slice(3) : list;
  $('#worksBody').innerHTML = rest.length ? rest.map((w, i) => rankRow(w, state.sort === 'hot' && !q ? (showPodium && pod ? i + 4 : i + 1) : 0, i)).join('') : (showPodium && pod && list.length ? '' : '<div class="empty">没有匹配的作品</div>');
  afterRender();
}
function viewFinalists(list) {
  app.innerHTML =
    '<section class="fin-hero"><div><h1>决赛晋级名单公布</h1>' +
    '<p class="hero-copy">从真实工作出发，让创造的价值被看见。</p></div></section>' +
    '<section class="fin-section" id="finlist"><div class="kicker en">FINALISTS &amp; RESULTS</div>' +
    '<h2>决赛晋级名单及排名公示</h2>' +
    '<p class="fin-copy">晋级名单由管理员确认产生，排名按累计有效赞实时公示，请注意查收。</p>' +
    '<details class="fin-details"><summary>展开查看决赛晋级名单与排名<span>＋</span></summary>' +
    (list.length ? '<div class="board board-wrap"><table class="rank-table"><caption>决赛晋级名单（按热度排名）</caption><thead><tr><th style="width:70px">排名</th><th>作品</th><th>队伍</th><th>负责人</th><th style="text-align:right">有效赞</th></tr></thead><tbody>' +
      list.map(w => '<tr class="' + (w.rank <= 3 ? 'top' : '') + '"><td class="r">' + String(w.rank).padStart(2, '0') + '</td>' +
        '<td class="t"><a href="#/work/' + w.id + '">' + esc(w.title) + '</a></td>' +
        '<td class="team">' + esc(w.team || w.group) + '</td><td class="leader">' + esc(w.leader) + '</td>' +
        '<td class="num" style="text-align:right">' + w.likes + '</td></tr>').join('') +
      '</tbody></table></div>' : '<div class="empty">晋级名单尚未公布，敬请期待。</div>') +
    '</details></section>' +
    (rulesOn() ? '<section class="fin-dark"><h2>决赛参赛须知</h2>' +
    '<div class="fin-grid"><div><span>决赛地点</span><strong>公司多功能厅</strong></div><div><span>参赛形式</span><strong>线下路演</strong></div></div>' +
    '<div class="fin-steps-label">进入决赛，你需要完成</div>' +
    '<div class="fin-steps"><div><i>01</i>作品展示</div><div><i>02</i>项目讲解</div><div><i>03</i>现场答辩</div></div></section>' : '') +
    '<div class="fin-note">决赛阶段，组委会将辅助参赛队伍完赛，请晋级队伍留意组委会通知' + (rulesOn() ? '，详见规则奖项页' : '') + '。</div>';
  afterRender();
}
function isImgAtt(name) { return /\.(png|jpe?g|webp|gif)$/i.test(String(name || '')); }
function openImgModal(src, title) {
  const old = document.querySelector('#imgModal'); if (old) old.remove();
  const m = document.createElement('div'); m.id = 'imgModal'; m.className = 'poster-modal open';
  m.innerHTML = '<div class="poster-box" style="max-width:920px"><img alt="' + esc(title || '截图预览') + '" src="' + esc(src) + '" style="max-height:78vh;object-fit:contain">' +
    '<div class="poster-ops"><a class="btn btn-primary" href="' + esc(src.replace(/\?inline=1$/, '')) + '" download>下载原图</a><button class="btn" id="imgClose">关闭</button></div></div>';
  document.body.appendChild(m);
  const close = () => m.remove();
  m.addEventListener('click', e => { if (e.target === m) close(); });
  m.querySelector('#imgClose').addEventListener('click', close);
}
function detailNavBar() {
  const from = sessionStorage.getItem('lh_detail_from') || '#/';
  if (from === '#/myworks') {
    return '<div class="detail-nav-bar"><button class="btn btn-sm btn-primary" data-act="backMine">← 继续浏览我的作品</button><button class="btn btn-sm" data-act="back">前往作品广场</button></div>';
  }
  if (from === '#/admin') {
    return '<div class="detail-nav-bar"><button class="btn btn-sm btn-primary" data-act="backAdmin">← 返回管理后台</button><button class="btn btn-sm" data-act="back">前往作品广场</button></div>';
  }
  return '<button class="detail-back" data-act="back">← 返回作品广场</button>';
}
function viewDetail(w) {
  const members = otherMembers(w).map(m => '<span class="chip">' + esc(m) + '</span>').join('');
  const safeLink = /^https?:\/\//.test(w.link || '') ? w.link : '';
  const urlCard = safeLink ? '<a class="detail-url-card" href="' + esc(safeLink) + '" target="_blank" rel="noopener noreferrer">' +
    (w.cover ? '<img class="detail-url-cover" src="' + esc(w.cover) + '" alt="">' : '<div class="detail-url-ph ' + coverTone(w) + '">' + coverPhInner(w) + '</div>') +
    '<span class="detail-url-cta">打开作品 ↗</span></a>' : '';
  const depts = String(w.dept || '').split(/[,，、]/).map(s => s.trim()).filter(Boolean);
  const stBadge = w.status === 'pending' ? '<span class="badge warn">待审核</span>' : (w.status === 'rejected' ? '<span class="badge red">已驳回</span>' : '');
  const metaItems = [
    w.group ? ['参赛组别', esc(w.group)] : null,
    w.team ? ['参赛队伍', esc(w.team)] : null,
    w.company ? ['所属企业', esc(w.company)] : null,
    w.leader ? ['项目负责人', esc(w.leader)] : null
  ].filter(Boolean);
  const metaHtml = '<div class="detail-meta-card">' +
    '<div class="detail-meta-grid">' + metaItems.map(([k, v]) => '<div class="dm-item"><span>' + k + '</span><strong>' + v + '</strong></div>').join('') + '</div>' +
    (depts.length ? '<div class="dm-depts"><span>参与部门</span><div class="dm-dept-list">' + depts.map(d => '<span class="dept-pill">' + esc(d) + '</span>').join('') + '</div></div>' : '') +
    '</div>';
  const coverInteractive = w.cover
    ? '<button type="button" class="detail-cover-btn" data-act="previewImg" data-src="' + esc(w.cover) + '" data-title="' + esc(w.title) + '"><img class="detail-cover" src="' + esc(w.cover) + '" alt="' + esc(w.title) + '"><span class="cover-zoom-tip">点击查看大图</span></button>'
    : coverHtml(w, true);
  const mediaHtml = w.video
    ? '<div class="detail-media-stage" id="detailMediaStage">' +
        (w.cover ? '<div class="media-switch"><button type="button" class="ms-btn active" data-act="mediaMode" data-v="video">演示视频</button><button type="button" class="ms-btn" data-act="mediaMode" data-v="cover">封面大图</button></div>' : '') +
        '<div class="media-pane" data-pane="video"><div class="detail-video-box"><video controls playsinline webkit-playsinline preload="metadata"' + (w.cover ? ' poster="' + esc(w.cover) + '"' : '') + ' src="' + esc(w.video) + '"></video></div></div>' +
        (w.cover ? '<div class="media-pane" data-pane="cover" style="display:none">' + coverInteractive + '</div>' : '') +
      '</div>'
    : '<div class="detail-media-stage">' + coverInteractive + '</div>';
  const imgAtts = (w.atts || []).filter(a => isImgAtt(a.name));
  const allAtts = w.atts || [];
  const hasAttSection = allAtts.length || w.attType || w.attLink;
  const attSectionHtml = hasAttSection
    ? '<div class="detail-section"><div class="detail-sec-head"><h2 class="detail-h2">作品附件</h2>' +
        (w.attType ? '<span class="badge green">' + esc(w.attType) + '</span>' : '') +
        (allAtts.length ? '<span class="hint">共 ' + allAtts.length + ' 个文件</span>' : '') + '</div>' +
      (imgAtts.length ? '<div class="detail-shots" style="margin-bottom:14px">' +
        imgAtts.map(a => '<button type="button" class="shot-card" data-act="previewImg" data-src="' + esc(a.url) + '" data-title="' + esc(a.name) + '"><img src="' + esc(a.url) + '" alt="' + esc(a.name) + '" loading="lazy"><span>' + esc(a.name) + '</span></button>').join('') +
        '</div>' : '') +
      (allAtts.length ? '<div class="att-list">' + allAtts.map(a => '<a class="att-item" href="' + esc(a.url) + '" download><span>' + esc(a.name) + '</span><span class="hint">' + (a.size > 1048576 ? (a.size / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(a.size / 1024)) + 'KB') + ' · 下载</span></a>').join('') + '</div>' : '') +
      (w.attLink ? '<p style="margin-top:10px">附件链接：<a href="' + esc(w.attLink) + '" target="_blank" rel="noopener noreferrer">' + esc(w.attLink) + '</a></p>' : '') +
      '</div>'
    : '';
  const summaryText = String(w.summary || '').trim();
  app.innerHTML =
    detailNavBar() +
    '<div class="detail-layout"><div class="detail-main reveal">' +
    '<div class="badges"><span class="badge green">' + esc(w.code) + '</span>' +
    (w.rank ? '<span class="badge">热度' + (w.tied ? '并列' : '') + '第 ' + w.rank + ' 名</span>' : '') +
    (w.finalist ? '<span class="badge green">晋级决赛</span>' : '') + stBadge +
    (w.demo ? '<span class="badge warn">演示数据</span>' : '') + '</div>' +
    '<h1 class="detail-title">' + esc(w.title) + '</h1>' +
    (summaryText && summaryText !== w.title ? '<div class="detail-lead">' + esc(summaryText) + '</div>' : '') +
    metaHtml +
    mediaHtml +
    '<div class="detail-section"><h2 class="detail-h2">作品描述</h2>' + renderRich(w.desc) + '</div>' +
    '<div class="detail-section"><h2 class="detail-h2">预期价值</h2><div class="detail-value-box">' + (w.value ? renderRich(w.value) : '<p>待完善</p>') + '</div></div>' +
    (w.aiTools ? '<div class="detail-section"><h2 class="detail-h2">AI 工具说明</h2><p>' + esc(w.aiTools) + '</p></div>' : '') +
    (w.prompt ? '<div class="detail-section"><h2 class="detail-h2">核心 Prompt</h2><p>' + esc(w.prompt) + '</p></div>' : '') +
    '<div class="detail-section"><h2 class="detail-h2">' + (w.divisions && w.divisions.length ? '项目团队与人员分工' : '项目团队') + '</h2>' +
    (w.divisions && w.divisions.length
      ? '<div class="detail-div-wrap"><table class="detail-div-table"><thead><tr><th style="width:88px">角色</th><th style="width:128px">成员姓名</th><th>核心分工</th></tr></thead><tbody>' +
        w.divisions.map(d => '<tr><td><span class="role-pill' + (d.role === '负责人' ? ' lead' : '') + '">' + esc(d.role || '组员') + '</span></td><td class="div-name">' + esc(d.name) + '</td><td class="div-duty">' + esc(d.duty) + '</td></tr>').join('') +
        '</tbody></table></div>'
      : '<div class="chips"><span class="chip lead">负责人 · ' + esc(w.leader) + '</span>' + members + '</div>') + '</div>' +
    attSectionHtml +
    (safeLink ? '<div class="detail-section"><h2 class="detail-h2">作品链接</h2>' + urlCard + '</div>' : '') +
    '</div><aside class="vote-panel reveal"><div class="vote-big" data-count="' + w.likes + '">0</div><div class="vote-label">累计有效赞</div>' +
    likeBtn(w, true) +
    '<button class="btn btn-block btn-primary" data-act="poster" data-id="' + w.id + '" style="margin-top:10px">分享海报（生成图片）</button>' +
    '<button class="btn btn-block" data-act="share" data-id="' + w.id + '" style="margin-top:10px">分享作品（复制链接）</button>' +
    (w.canEdit ? '<button class="btn btn-block' + (w.status === 'rejected' ? ' btn-primary' : '') + '" data-act="edit" data-id="' + w.id + '" data-from="#/work/' + w.id + '" style="margin-top:10px">' + (w.status === 'rejected' ? '编辑并重新提交' : '编辑作品') + '</button><div class="hint" style="text-align:center;margin-top:6px;font-size:12px">' + (w.status === 'rejected' ? '已驳回，修改保存后将重新进入待审核' : '可在我的作品中修改') + '</div>' : (w.isOwner ? '<div class="hint" style="text-align:center;margin-top:10px;font-size:12px">已过编辑截止时间，作品已锁定不可编辑</div>' : '')) +
    (w.isOwner && w.canDelete ? '<button class="btn btn-block btn-danger" data-act="selfDel" data-id="' + w.id + '" data-code="' + esc(w.code) + '" data-title="' + esc(w.title) + '" data-likes="' + (w.likes || 0) + '" style="margin-top:10px">删除作品</button>' : '') +
    '<div class="remaining">' + (state.settings.votingOpen ? (state.me ? '今日剩余 ' + state.remaining + ' 票 · 每作品每日 1 票' : '每人每天 3 票，登录后可点赞') : '点赞未开放或已结束') + '</div>' +
    '</aside></div>';
  const dv = app.querySelector('video');
  if (dv) { dv.muted = false; dv.volume = 1; }
  afterRender();
}
function wrapText(x, text, maxW, maxLines) {
  const lines = []; let line = '';
  for (const ch of String(text || '')) {
    if (line && x.measureText(line + ch).width > maxW) {
      lines.push(line); line = ch;
      if (lines.length >= maxLines) { lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…'; return lines; }
    } else line += ch;
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}
async function makePoster(w) {
  toast('海报生成中…');
  const W = 750, H = 1334;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const F = '"PingFang SC","Microsoft YaHei",sans-serif';
  x.fillStyle = '#f8f5f0'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#087d42'; x.font = '700 26px ' + F; x.fillText('AI 大赛作品评比', 48, 152);
  x.fillStyle = '#121513'; x.font = '900 54px ' + F;
  let y = 226;
  wrapText(x, w.title, W - 96, 3).forEach(l => { x.fillText(l, 48, y); y += 68; });
  y += 2; x.font = '600 24px ' + F; x.fillStyle = '#5c645e';
  x.fillText(w.code + ' · ' + (w.team || w.group) + ' · 负责人 ' + w.leader, 48, y); y += 40;
  x.font = '400 22px ' + F; x.fillStyle = '#858d87';
  const posterDesc = richPlain(w.summary || '') || richPlain(w.value || '') || richPlain(w.desc || '');
  wrapText(x, posterDesc, W - 96, 2).forEach(l => { x.fillText(l, 48, y); y += 34; });
  y = Math.max(y + 52, 470); x.fillStyle = '#121513'; x.font = '900 92px ' + F;
  const likesStr = String(w.likes); x.fillText(likesStr, 48, y + 76);
  const lw = x.measureText(likesStr).width;
  x.font = '700 26px ' + F; x.fillStyle = '#666d68';
  x.fillText('累计有效赞' + (w.rank ? ' · 热度第 ' + w.rank + ' 名' : ''), 48 + lw + 20, y + 70);
  x.fillStyle = '#41d87e'; x.fillRect(48, y + 100, 220, 10);
  const url = location.origin + location.pathname + '#/work/' + w.id;
  const qy = H - 360;
  if (window.qrcode) {
    const qr = window.qrcode(0, 'M'); qr.addData(url); qr.make();
    const n = qr.getModuleCount(), qs = 232, cell = qs / n;
    x.fillStyle = '#fff'; x.fillRect(48, qy, qs + 28, qs + 28);
    x.fillStyle = '#121513';
    for (let r = 0; r < n; r++) for (let cc = 0; cc < n; cc++) if (qr.isDark(r, cc)) x.fillRect(62 + cc * cell, qy + 14 + r * cell, cell + .5, cell + .5);
  }
  x.fillStyle = '#121513'; x.font = '900 30px ' + F;
  x.fillText('扫码为 TA 投票', 330, qy + 46);
  x.font = '400 22px ' + F; x.fillStyle = '#666d68';
  x.fillText('每人每天 3 票 · 当日可撤', 330, qy + 92);
  x.fillStyle = '#087d42'; x.font = '700 22px ' + F;
  x.fillText('公开演示 · Spark Arena', 330, qy + 130);
  c.toBlob(blob => { openPosterModal(c.toDataURL('image/png'), w.code, blob); }, 'image/png');
}
function openPosterModal(dataUrl, code, blob) {
  const old = document.querySelector('#posterModal');
  if (old) old.remove();
  const m = document.createElement('div');
  m.id = 'posterModal'; m.className = 'poster-modal open';
  m.innerHTML = '<div class="poster-box"><img alt="分享海报预览" src="' + dataUrl + '">' +
    '<div class="poster-ops"><button class="btn btn-primary" id="posterSave">保存</button><button class="btn" id="posterDl">直接下载</button><button class="btn" id="posterClose">关闭</button></div></div>';
  document.body.appendChild(m);
  const close = () => m.remove();
  m.addEventListener('click', e => { if (e.target === m) close(); });
  m.querySelector('#posterClose').addEventListener('click', close);
  m.querySelector('#posterDl').addEventListener('click', () => {
    const a = document.createElement('a');
    a.download = '分享海报-' + code + '.png'; a.href = dataUrl; a.click();
    toast('已下载到浏览器默认下载目录');
  });
  const canPick = typeof window.showSaveFilePicker === 'function';
  m.querySelector('#posterSave').style.display = canPick ? '' : 'none';
  m.querySelector('#posterSave').addEventListener('click', async () => {
    try {
      const fh = await window.showSaveFilePicker({ suggestedName: '分享海报-' + code + '.png', types: [{ description: 'PNG 图片', accept: { 'image/png': ['.png'] } }] });
      const ws = await fh.createWritable();
      await ws.write(blob); await ws.close();
      toast('已保存到你选择的路径');
    } catch (e) {
      if (e && e.name === 'AbortError') toast('已取消保存');
      else toast('保存失败，请改用直接下载');
    }
  });
}
function openLogoutModal() {
  const old = document.querySelector('#logoutModal'); if (old) old.remove();
  const m = document.createElement('div'); m.id = 'logoutModal'; m.className = 'poster-modal open';
  m.innerHTML = '<div class="poster-box" style="max-width:420px"><h3 style="margin:0 0 8px;font-size:18px;font-weight:900">全部设备下线</h3>' +
    '<p class="hint" style="margin:0 0 12px">后果：本账号在<strong>所有设备／浏览器</strong>的登录会话立即失效（含当前页面），需重新登录才能继续操作；作品与投票数据不受影响。</p>' +
    '<div class="field" style="margin:0 0 12px"><label>请输入本账号密码确认</label><input type="password" id="logoutPwd" placeholder="当前账号密码"></div>' +
    '<div style="display:flex;gap:8px"><button class="btn btn-danger" id="logoutConfirm" style="flex:1">确认全部下线</button><button class="btn" id="logoutCancel" style="flex:1">取消</button></div></div>';
  document.body.appendChild(m);
  const close = () => m.remove();
  m.addEventListener('click', e => { if (e.target === m) close(); });
  m.querySelector('#logoutCancel').addEventListener('click', close);
  m.querySelector('#logoutConfirm').addEventListener('click', async () => {
    const pwd = m.querySelector('#logoutPwd').value;
    if (!pwd) { toast('请输入密码'); return; }
    try { await api('/api/logout-all', { method: 'POST', body: JSON.stringify({ password: pwd }) }); close(); state.me = null; toast('全部设备已下线'); location.hash = '#/login'; }
    catch (e) { toast(e.message); }
  });
}
function openSelfDeleteModal(id, code, title, likes) {
  const old = document.querySelector('#selfDelModal'); if (old) old.remove();
  const m = document.createElement('div'); m.id = 'selfDelModal'; m.className = 'poster-modal open';
  const likeWarn = Number(likes) > 0 ? '该作品当前已获 <strong>' + Number(likes) + ' 赞</strong>，删除后点赞记录将一并清空，' : '';
  m.innerHTML = '<div class="poster-box" style="max-width:440px"><h3 style="margin:0 0 8px;font-size:18px;font-weight:900;color:var(--danger)">删除作品</h3>' +
    '<p class="hint" style="margin:0 0 12px;line-height:1.6">确认删除作品 <strong>' + esc(code ? code + ' · ' + title : title) + '</strong>？<br>' + likeWarn + '删除后不可恢复，附件与视频将一并移除。</p>' +
    '<div style="display:flex;gap:8px"><button class="btn btn-danger" id="selfDelConfirm" style="flex:1">确认删除</button><button class="btn" id="selfDelCancel" style="flex:1">取消</button></div></div>';
  document.body.appendChild(m);
  const close = () => m.remove();
  m.querySelector('#selfDelCancel').focus();
  m.addEventListener('click', e => { if (e.target === m) close(); });
  m.querySelector('#selfDelCancel').addEventListener('click', close);
  const submit = async () => {
    try {
      await api('/api/works/' + id + '/delete', { method: 'POST' });
      close(); toast('作品已删除');
      if (location.hash === '#/myworks') render(); else location.hash = '#/myworks';
    } catch (e) { toast(e.message); }
  };
  m.querySelector('#selfDelConfirm').addEventListener('click', submit);
}
function openPwdConfirmModal({ title, desc, confirmText = '确认执行', danger = true, onConfirm }) {
  const old = document.querySelector('#pwdConfirmModal'); if (old) old.remove();
  const m = document.createElement('div'); m.id = 'pwdConfirmModal'; m.className = 'poster-modal open';
  m.innerHTML = '<div class="poster-box" style="max-width:440px"><h3 style="margin:0 0 8px;font-size:18px;font-weight:900;' + (danger ? 'color:var(--danger)' : '') + '">' + esc(title) + '</h3>' +
    '<p class="hint" style="margin:0 0 12px;line-height:1.6">' + desc + '</p>' +
    '<div class="field" style="margin:0 0 12px"><label>请输入管理员登录密码确认</label><input type="password" id="pwdConfirmInput" placeholder="当前管理员密码" autocomplete="current-password"></div>' +
    '<div style="display:flex;gap:8px"><button class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" id="pwdConfirmOk" style="flex:1">' + esc(confirmText) + '</button><button class="btn" id="pwdConfirmCancel" style="flex:1">取消</button></div></div>';
  document.body.appendChild(m);
  const close = () => m.remove();
  const inp = m.querySelector('#pwdConfirmInput');
  const okBtn = m.querySelector('#pwdConfirmOk');
  if (inp) setTimeout(() => inp.focus(), 30);
  m.addEventListener('click', e => { if (e.target === m) close(); });
  m.querySelector('#pwdConfirmCancel').addEventListener('click', close);
  const submit = async () => {
    const pwd = inp ? inp.value : '';
    if (!pwd) { toast('请输入管理员密码'); if (inp) inp.focus(); return; }
    okBtn.disabled = true;
    try { await onConfirm(pwd); close(); }
    catch (e) { okBtn.disabled = false; toast(e.message); if (inp) inp.select(); }
  };
  okBtn.addEventListener('click', submit);
  if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
}
function viewLogin() {
  const t = state.authTab;
  app.innerHTML = '<div class="login-shell">' +
    '<div class="form-card" style="margin:0"><div class="auth-tabs"><button data-act="authTab" data-v="login" class="' + (t === 'login' ? 'active' : '') + '">登录</button><button data-act="authTab" data-v="register" class="' + (t === 'register' ? 'active' : '') + '">注册</button></div>' +
    (t === 'login'
      ? '<h1>登录</h1><p class="hint">使用本浏览器中的演示昵称登录。请勿填写真实姓名或密码。</p><form id="loginForm"><div class="field"><label>演示昵称 <em>*</em></label><input name="name" maxlength="20" required placeholder="输入演示昵称"></div><button class="btn btn-primary btn-block">登录</button></form>'
      : '<h1>注册</h1><p class="hint">创建仅用于当前浏览器的演示身份。请勿填写真实姓名。</p><form id="regForm"><div class="field"><label>演示昵称 <em>*</em></label><input name="name" maxlength="20" required placeholder="输入演示昵称"></div><button class="btn btn-primary btn-block">注册并登录</button></form>') +
    '</div></div>';
  const bind = (id, path, extra) => {
    const f = document.querySelector(id); if (!f) return;
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(f);
      try {
        const payload = { name: fd.get('name') };
        const r = await api(path, { method: 'POST', body: JSON.stringify(payload) });
        state.me = r.user; state.mustChange = !!r.mustChange;
        toast((extra ? '注册成功：' : '登录成功：') + r.user.name);
        if (state.mustChange) { location.hash = '#/change-password'; return; }
        const ret = localStorage.getItem('lh_return') || '#/'; localStorage.removeItem('lh_return');
        location.hash = ret;
      } catch (err) { toast(err.message); }
    });
  };
  bind('#loginForm', '/api/login', false);
  bind('#regForm', '/api/register', true);
}
function viewChangePassword() {
  app.innerHTML = '<div class="login-shell"><div class="form-card" style="margin:0"><h1>修改密码</h1><p class="hint">首次登录或管理员重置后须修改密码。修改后所有设备下线，需重新登录。</p>' +
    '<form id="cpForm"><div class="field"><label>原密码（首次设置可留空）</label><input type="password" name="old"></div>' +
    '<div class="field"><label>新密码 <em>*</em></label><input type="password" name="password" required minlength="8" placeholder="≥8位含两类字符"></div>' +
    '<div class="field"><label>确认新密码 <em>*</em></label><input type="password" name="password2" required minlength="8"></div>' +
    '<button class="btn btn-primary btn-block">保存并重新登录</button></form></div></div>';
  $('#cpForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (fd.get('password') !== fd.get('password2')) { toast('两次密码不一致'); return; }
    try {
      await api('/api/change-password', { method: 'POST', body: JSON.stringify({ old: fd.get('old'), password: fd.get('password') }) });
      state.me = null; state.mustChange = false;
      toast('密码已修改，请重新登录');
      location.hash = '#/login';
    } catch (err) { toast(err.message); }
  });
}
function richFieldHtml(name, label, required, max, rawVal, ph) {
  const initHtml = rawVal ? (/<(p|br|b|strong|i|em|u|h[34]|ul|ol|li|blockquote|code|div|span|font|table)\b/i.test(rawVal) ? cleanRichClient(rawVal) : '<p>' + esc(rawVal).replace(/\n/g, '<br>') + '</p>') : '';
  const colors = [['#0f2419', '默认黑'], ['#d92d20', '赛事红'], ['#087d42', '生态绿'], ['#1d4ed8', '商务蓝'], ['#d97706', '琥珀橙'], ['#6b7280', '高级灰']];
  const emojis = ['🚀', '💡', '✅', '🔥', '📊', '⚡', '🎯', '🏆', '👍', '📌', '📝', '🤝', '💰', '📈', '🎉', '✨'];
  const tblSizes = ['2x3', '3x3', '4x3', '4x4'];
  return '<div class="field" data-field="' + name + '"><label>' + label + (required ? ' <em>*</em>' : '') + '</label>' +
    '<div class="rt-wrap"><div class="rt-bar">' +
    '<button type="button" class="rt-btn" data-cmd="bold" data-sel="1" title="先选中文字再加粗"><b>B</b></button>' +
    '<button type="button" class="rt-btn" data-cmd="italic" data-sel="1" title="先选中文字再斜体"><i>I</i></button>' +
    '<button type="button" class="rt-btn" data-cmd="underline" data-sel="1" title="先选中文字再下划线"><u>U</u></button>' +
    '<div class="rt-pop-wrap"><button type="button" class="rt-btn rt-pop-btn" data-pop="color" title="文字颜色">🎨</button>' +
    '<div class="rt-pop" data-pop-panel="color">' + colors.map(([c, n]) => '<button type="button" class="rt-swatch" data-color="' + c + '" title="' + n + '" style="background:' + c + '"></button>').join('') + '</div></div>' +
    '<span class="rt-sep"></span>' +
    '<button type="button" class="rt-btn" data-cmd="formatBlock" data-arg="p" title="正文">正文</button>' +
    '<button type="button" class="rt-btn" data-cmd="formatBlock" data-arg="h3" title="小标题">H3</button>' +
    '<button type="button" class="rt-btn" data-cmd="justifyLeft" title="左对齐">左</button>' +
    '<button type="button" class="rt-btn" data-cmd="justifyCenter" title="居中">中</button>' +
    '<button type="button" class="rt-btn" data-cmd="justifyRight" title="右对齐">右</button>' +
    '<span class="rt-sep"></span>' +
    '<button type="button" class="rt-btn" data-cmd="insertUnorderedList" title="无序列表">• 列表</button>' +
    '<button type="button" class="rt-btn" data-cmd="insertOrderedList" title="有序列表">1. 列表</button>' +
    '<div class="rt-pop-wrap"><button type="button" class="rt-btn rt-pop-btn" data-pop="table" title="插入表格">表格</button>' +
    '<div class="rt-pop" data-pop-panel="table">' + tblSizes.map(s => '<button type="button" class="rt-tbl-opt" data-tbl="' + s + '">' + s.replace('x', ' × ') + '</button>').join('') + '</div></div>' +
    '<div class="rt-pop-wrap"><button type="button" class="rt-btn rt-pop-btn" data-pop="emoji" title="插入表情">😊</button>' +
    '<div class="rt-pop rt-emoji-grid" data-pop-panel="emoji">' + emojis.map(em => '<button type="button" class="rt-em" data-em="' + em + '">' + em + '</button>').join('') + '</div></div>' +
    '<button type="button" class="rt-btn" data-cmd="removeFormat" title="清除格式">清除</button>' +
    '<span class="rt-count" data-count-for="' + name + '">0 / ' + max + '</span></div>' +
    '<div class="rt-ed" contenteditable="true" data-name="' + name + '" data-max="' + max + '"' + (required ? ' data-req="1"' : '') + ' data-ph="' + esc(ph) + '">' + initHtml + '</div>' +
    '<input type="hidden" name="' + name + '" value="' + esc(initHtml) + '"></div></div>';
}
function submitDraftKey() { return demoKey + ':draft:' + (state.me ? state.me.name : 'anon'); }
function readSubmitDraft() {
  try {
    const raw = localStorage.getItem(submitDraftKey());
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return null;
    return {...d, cover: mediaUrls.get(d.cover) || '', video: mediaUrls.get(d.video) || ''};
  } catch { return null; }
}
function clearSubmitDraft() { try { localStorage.removeItem(submitDraftKey()); } catch {} }
function workFormHtml(w, draft) {
  const init = w || draft || null;
  const groups = state.settings.groups || [];
  const v = k => esc(init ? init[k] : '');
  return '<form id="workForm" novalidate>' +
    '<div class="field" data-field="title"><label>作品名 <em>*</em></label><input name="title" maxlength="60" required value="' + v('title') + '" placeholder=""></div>' +
    '<div class="field" data-field="team"><label>队伍名 <em>*</em></label><input name="team" maxlength="30" required value="' + v('team') + '" placeholder=""></div>' +
    '<div class="field" data-field="company"><label>所属企业</label><input name="company" maxlength="40" value="' + (init && init.company != null ? v('company') : '') + '"></div>' +
    '<div class="field" data-field="group"><label>组别 <em>*</em></label><select name="group" id="groupSelect" required><option value="">请选择组别</option>' + groups.map(g => '<option value="' + esc(g.g) + '"' + (init && init.group === g.g ? ' selected' : '') + '>' + esc(g.g) + ' · ' + esc(g.dept) + '</option>').join('') + '</select></div>' +
    '<div class="field" data-field="dept"><label>参与部门（多选） <em>*</em></label>' +
    '<div class="cb-wrap" id="deptCb"></div>' +
    '<input type="hidden" name="dept" id="deptVal" value="' + v('dept') + '"></div>' +
    '<div class="field" data-field="leader"><label>项目负责人 <em>*</em></label>' +
    '<div class="cb-wrap" id="leaderCb"></div>' +
    '<input type="hidden" name="leader" id="leaderVal" value="' + v('leader') + '"></div>' +
    '<div class="field" data-field="members"><label>项目组员（多选） <em>*</em></label>' +
    '<div class="cb-wrap" id="memberCb"></div>' +
    '<input type="hidden" name="members" id="membersVal" value="' + esc(init ? (Array.isArray(init.members) ? init.members.join(',') : (init.members || '')) : '') + '"></div>' +
    '<div class="field" data-field="divisions"><label>人员分工 <em>*</em></label>' +
    '<div class="div-table-wrap" id="divisionWrap"></div></div>' +
    '<div class="field" data-field="summary"><label>一句话简介 <em>*</em></label><input name="summary" maxlength="80" required value="' + v('summary') + '" placeholder="展示在作品卡片上"></div>' +
    richFieldHtml('desc', '作品描述', true, 2000, init && init.desc ? init.desc : '', '做了什么、怎么做的、成果是什么') +
    richFieldHtml('value', '预期价值', true, 2000, init && init.value ? init.value : '', '') +
    '<div class="field" data-field="attType"><label>作品附件类型 <em>*</em></label><select name="attType" id="attType" required><option value="">请选择作品附件类型</option>' + ['技能', '连接器', '套件', '自动任务', '文档类', '表格类', '其他'].map(t => '<option value="' + t + '"' + (init && init.attType === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>' +
    '<div class="field" data-field="attachments"><label>作品附件 <em>*</em></label><div class="up-row"><button type="button" class="btn btn-sm up-trigger" data-target="attFile"><span class="up-ico">⬆</span>上传</button><span class="up-name" id="attName"></span></div><input type="file" id="attFile" style="display:none">' +
    '<div class="chips" id="attList" style="margin-top:8px"></div></div>' +
    '<div class="field" data-field="cover"><label>封面图 <em>*</em></label><div class="up-row"><button type="button" class="btn btn-sm up-trigger" data-target="coverFile"><span class="up-ico">⬆</span>上传</button><span class="up-name" id="coverName">' + (init && init.cover ? '已上传' : '') + '</span></div><input type="file" id="coverFile" accept="image/png,image/jpeg,image/webp" style="display:none">' +
    '<div class="cover-preview" id="coverPreview"' + (init && init.cover ? ' style="display:block"' : '') + '><img id="coverImg" alt="封面预览"' + (init && init.cover ? ' src="' + esc(init.cover) + '"' : '') + '></div></div>' +
    '<div class="field" data-field="video"><label>作品展示（视频 ≤3分钟 / ≤20MB，推荐 MP4）</label><div class="up-row"><button type="button" class="btn btn-sm up-trigger" data-target="videoFile"><span class="up-ico">⬆</span>上传</button><span class="up-name" id="videoName">' + (init && init.video ? '已上传' : '') + '</span></div><input type="file" id="videoFile" accept="video/mp4,video/webm,video/quicktime" style="display:none">' +
    '<div class="cover-preview" id="videoPreview"' + (init && init.video ? ' style="display:block"' : '') + '><video id="videoPrev" controls playsinline webkit-playsinline preload="metadata"' + (init && init.video ? ' src="' + esc(init.video) + '"' : '') + ' style="width:100%;display:block"></video></div></div>' +
    (w ? '' : '<div class="field" data-field="confirm" style="margin:16px 0"><label class="confirm-line"><input type="checkbox" name="confirm" required' + (draft && draft.confirm ? ' checked' : '') + '><span>我确认以上信息真实有效，作品为本小组原创或深度再创作，不侵权，外部素材已标注来源；同意按大赛规则展示与评比。</span></label></div>') +
    (w
      ? '<button class="btn btn-primary btn-block" type="submit">' + (w.status === 'rejected' ? '保存并重新提交审核' : '保存修改') + '</button>'
      : '<div class="submit-actions"><button class="btn" type="button" id="saveDraftBtn">暂存草稿</button><button class="btn btn-primary" type="submit">提交申报</button></div>') + '</form>';
}
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 512 / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let q = 0.85, data = c.toDataURL('image/jpeg', q);
      while (data.length > 200 * 1024 * 1.37 && q > 0.3) { q -= 0.15; data = c.toDataURL('image/jpeg', q); }
      if (data.length > 200 * 1024 * 1.37) reject(new Error('图片压缩后仍超 200KB'));
      else resolve(data);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
    img.src = url;
  });
}
function mountCombobox(el, opts) {
  const multi = !!opts.multi;
  const maxLen = opts.maxLen || 40;
  let values = (opts.initial || []).filter(Boolean);
  let items = [];
  let hi = 0;
  let open = false;
  let timer = null;
  let reqSeq = 0;

  el.innerHTML =
    '<div class="cb-box" tabindex="-1">' +
    '<div class="cb-tags"></div>' +
    '<input type="text" class="cb-input" autocomplete="off" maxlength="' + maxLen + '" placeholder="' + esc(opts.placeholder || '点击选择或输入搜索') + '">' +
    '<button type="button" class="cb-clear" title="清空" aria-label="清空">×</button>' +
    '<span class="cb-arrow" aria-hidden="true"></span>' +
    '</div><div class="cb-menu"></div>';

  const box = el.querySelector('.cb-box');
  const tagsEl = el.querySelector('.cb-tags');
  const inp = el.querySelector('.cb-input');
  const clearBtn = el.querySelector('.cb-clear');
  const menu = el.querySelector('.cb-menu');

  const sync = () => {
    tagsEl.innerHTML = values.map(v =>
      '<span class="cb-tag"><span>' + esc(v) + '</span><button type="button" data-rm="' + esc(v) + '" aria-label="移除">×</button></span>'
    ).join('');
    clearBtn.style.display = values.length ? 'inline-flex' : 'none';
    inp.placeholder = values.length ? (multi ? '继续搜索或新增…' : '') : (opts.placeholder || '点击选择或输入搜索');
    if (opts.onChange) opts.onChange(values.slice());
  };

  const closeMenu = () => { open = false; menu.classList.remove('open'); box.classList.remove('focus'); };

  const renderMenu = () => {
    const q = inp.value.trim();
    const hasExact = q && items.some(it => it.value.toLowerCase() === q.toLowerCase());
    const rows = [];
    let lastRec = null;
    items.forEach(it => {
      if (!q && it.recommended !== undefined && it.recommended !== lastRec) {
        if (it.recommended) rows.push({ hdr: '本组 / 已选部门推荐' });
        else if (lastRec === true) rows.push({ hdr: '全部人员' });
        lastRec = it.recommended;
      }
      rows.push({ item: it });
    });
    if (q && !hasExact && !(opts.isBlocked && opts.isBlocked(q))) rows.push({ create: q });
    const selectable = rows.filter(r => !r.hdr);
    if (hi >= selectable.length) hi = Math.max(0, selectable.length - 1);
    let idx = 0;
    if (!rows.length) {
      menu.innerHTML = '<div class="cb-empty">' + (q ? '无匹配项，按回车直接新增' : '暂无可选项，输入名称可新增') + '</div>';
    } else {
      menu.innerHTML = rows.map(r => {
        if (r.hdr) return '<div class="cb-group-hd">' + esc(r.hdr) + '</div>';
        const cur = idx++;
        const actCls = cur === hi ? ' active' : '';
        if (r.create) {
          return '<button type="button" class="cb-opt cb-create' + actCls + '" data-idx="' + cur + '" data-create="' + esc(r.create) + '">＋ 新增「' + esc(r.create) + '」<span class="cb-sub">回车确认</span></button>';
        }
        const sel = values.includes(r.item.value);
        return '<button type="button" class="cb-opt' + (sel ? ' selected' : '') + actCls + '" data-idx="' + cur + '" data-val="' + esc(r.item.value) + '">' +
          '<span class="cb-opt-main"><strong>' + esc(r.item.label || r.item.value) + '</strong>' + (r.item.sub ? '<span class="cb-sub">' + esc(r.item.sub) + '</span>' : '') + '</span>' +
          (sel ? '<span class="cb-tick">✓</span>' : '') + '</button>';
      }).join('');
    }
    menu.classList.add('open');
  };

  const fetchAndOpen = async () => {
    open = true;
    box.classList.add('focus');
    const seq = ++reqSeq;
    try {
      const list = await opts.load(inp.value.trim());
      if (seq !== reqSeq || !open) return;
      items = list || [];
      hi = 0;
      renderMenu();
    } catch {
      if (seq === reqSeq) { items = []; renderMenu(); }
    }
  };

  const choose = (val, isNew) => {
    const v = String(val || '').trim().slice(0, maxLen);
    if (!v) return;
    if (opts.canAdd && !opts.canAdd(v)) { inp.value = ''; return; }
    if (multi) {
      const i = values.indexOf(v);
      if (i > -1 && !isNew) values.splice(i, 1);
      else if (i < 0) values.push(v);
    } else {
      values = [v];
    }
    if (isNew && opts.onCreate) opts.onCreate(v);
    inp.value = '';
    sync();
    if (multi) { fetchAndOpen(); inp.focus(); }
    else closeMenu();
  };

  box.addEventListener('mousedown', e => {
    if (e.target.closest('[data-rm]') || e.target.closest('.cb-clear')) return;
    if (e.target !== inp) { e.preventDefault(); inp.focus(); }
    if (!open) fetchAndOpen();
  });
  tagsEl.addEventListener('mousedown', e => {
    const rm = e.target.closest('[data-rm]');
    if (!rm) return;
    e.preventDefault(); e.stopPropagation();
    values = values.filter(x => x !== rm.dataset.rm);
    sync();
    if (open) renderMenu();
  });
  clearBtn.addEventListener('mousedown', e => {
    e.preventDefault(); e.stopPropagation();
    values = []; inp.value = '';
    sync();
    if (open) renderMenu();
  });
  menu.addEventListener('mousedown', e => {
    e.preventDefault();
    const cr = e.target.closest('[data-create]');
    if (cr) { choose(cr.dataset.create, true); return; }
    const op = e.target.closest('[data-val]');
    if (op) { choose(op.dataset.val, false); }
  });
  inp.addEventListener('focus', () => { if (!open) fetchAndOpen(); });
  inp.addEventListener('blur', () => { setTimeout(() => { if (!el.contains(document.activeElement)) closeMenu(); }, 120); });
  inp.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(fetchAndOpen, opts.debounce || 120);
  });
  inp.addEventListener('keydown', e => {
    if (e.key === 'Backspace' && !inp.value && values.length) {
      values.pop(); sync(); if (open) renderMenu(); return;
    }
    if (e.key === 'Escape') { closeMenu(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) { fetchAndOpen(); return; }
      const btns = menu.querySelectorAll('.cb-opt');
      if (!btns.length) return;
      hi = e.key === 'ArrowDown' ? (hi + 1) % btns.length : (hi - 1 + btns.length) % btns.length;
      renderMenu();
      const act = menu.querySelector('.cb-opt.active');
      if (act) act.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const act = menu.querySelector('.cb-opt.active');
      if (open && act) {
        if (act.dataset.create) choose(act.dataset.create, true);
        else if (act.dataset.val) choose(act.dataset.val, false);
      } else {
        const q = inp.value.trim();
        if (q) {
          const hit = items.find(it => it.value.toLowerCase() === q.toLowerCase());
          choose(hit ? hit.value : q, !hit);
        }
      }
    }
  });

  sync();
  return {
    getValues: () => values.slice(),
    setValues: arr => { values = [...new Set((arr || []).filter(Boolean))]; sync(); if (open) renderMenu(); },
    focus: () => inp.focus()
  };
}
function bindWorkForm(w, draft) {
  const init = w || draft || null;
  let coverUrl = init && init.cover ? init.cover : '';
  let videoUrl = init && init.video ? init.video : '';
  let deptByGroup = {};
  let allDepts = [];
  let deptTouched = !!(init && init.dept);
  const atts = (init && Array.isArray(init.atts) ? init.atts : []).slice();
  const initDepts = (init && init.dept ? init.dept : '').split(',').map(s => s.trim().split('/').pop()).filter(Boolean);
  const initLeader = init && init.leader ? [init.leader] : [];
  const initMembers = (init && Array.isArray(init.members) ? init.members : String((init && init.members) || '').split(',').map(s => s.trim())).filter(Boolean);

  const form = $('#workForm');
  const fieldBox = key => form && form.querySelector('[data-field="' + key + '"]');
  const clearFieldErr = key => {
    const box = fieldBox(key);
    if (!box) return;
    box.classList.remove('is-invalid', 'err-shake');
    const cl = box.querySelector('.confirm-line');
    if (cl) cl.classList.remove('is-invalid');
    const old = box.querySelector('.field-err');
    if (old) old.remove();
  };
  const setFieldErr = (key, msg) => {
    const box = fieldBox(key);
    if (!box) return null;
    box.classList.add('is-invalid');
    const cl = box.querySelector('.confirm-line');
    if (cl) cl.classList.add('is-invalid');
    let err = box.querySelector('.field-err');
    if (!err) {
      err = document.createElement('div');
      err.className = 'field-err';
      err.setAttribute('role', 'alert');
      box.appendChild(err);
    }
    err.textContent = msg;
    return box;
  };
  const clearAllErrs = () => form && form.querySelectorAll('[data-field]').forEach(el => clearFieldErr(el.dataset.field));

  const deptVal = $('#deptVal'), leaderVal = $('#leaderVal'), mVal = $('#membersVal'), gs = $('#groupSelect');
  const persistCustom = (type, name) => {
    api('/api/custom', { method: 'POST', body: JSON.stringify({ type, name }) }).catch(() => {});
    toast('已新增并加入公共' + (type === 'dept' ? '部门' : '人员') + '库：' + name);
  };

  /* 1. 参与部门（多选 Combobox） */
  const deptCb = mountCombobox($('#deptCb'), {
    multi: true,
    maxLen: 40,
    initial: initDepts,
    placeholder: '点击选择部门，或输入搜索 / 新增',
    debounce: 40,
    load: async q => {
      const g = gs ? gs.value : '';
      const gSet = new Set((deptByGroup[g] || []));
      const ql = q.toLowerCase();
      const base = [...new Set([...allDepts, ...deptCb.getValues()])];
      const filtered = ql ? base.filter(n => n.toLowerCase().includes(ql)) : base;
      filtered.sort((a, b) => (gSet.has(b) ? 1 : 0) - (gSet.has(a) ? 1 : 0));
      return filtered.map(n => ({ value: n, label: n, sub: gSet.has(n) ? g : '', recommended: gSet.size ? gSet.has(n) : undefined }));
    },
    onChange: vals => { deptVal.value = vals.join(','); if (vals.length) clearFieldErr('dept'); },
    onCreate: name => { if (!allDepts.includes(name)) allDepts.unshift(name); persistCustom('dept', name); }
  });
  $('#deptCb').addEventListener('mousedown', () => { deptTouched = true; });
  api('/api/depts').then(d => {
    deptByGroup = d.byGroup || {};
    allDepts = (d.depts || []).slice();
    initDepts.forEach(x => { if (!allDepts.includes(x)) allDepts.push(x); });
  }).catch(() => {});
  if (gs) gs.addEventListener('change', () => {
    const g = gs.value;
    if (g) clearFieldErr('group');
    if (!deptTouched && g && deptByGroup[g] && deptByGroup[g].length) {
      deptCb.setValues(deptByGroup[g]);
    }
  });

  const loadPeople = async q => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (gs && gs.value) params.set('group', gs.value);
    if (deptVal.value) params.set('depts', deptVal.value);
    const d = await api('/api/people?' + params.toString());
    return (d.people || []).map(p => ({
      value: p.name,
      label: p.name,
      sub: [p.dept, p.group].filter(Boolean).join(' · '),
      recommended: !q && (params.has('group') || params.has('depts')) ? !!p.recommended : undefined
    }));
  };

  /* 人员分工在线表格（自动联动负责人+组员，保留已填分工） */
  const dutyMap = new Map();
  if (init && Array.isArray(init.divisions)) {
    init.divisions.forEach(d => { if (d && d.name) dutyMap.set(String(d.name).trim(), String(d.duty || '')); });
  }
  const divisionWrap = $('#divisionWrap');
  const getDivisionPeople = () => {
    const lead = (leaderVal.value || '').trim();
    const mems = (mVal.value || '').split(',').map(s => s.trim()).filter(x => x && x !== lead);
    const list = [];
    if (lead) list.push({ role: '负责人', name: lead });
    mems.forEach(m => list.push({ role: '组员', name: m }));
    return list;
  };
  const renderDivisions = () => {
    if (!divisionWrap) return;
    const people = getDivisionPeople();
    if (!people.length) {
      divisionWrap.innerHTML = '<div class="div-empty">请先在上方选择「项目负责人」或「项目组员」，此处将自动带入成员名单</div>';
      return;
    }
    divisionWrap.innerHTML = '<table class="div-table"><thead><tr><th style="width:82px">角色</th><th style="width:116px">成员姓名</th><th>核心分工 <em>*</em></th></tr></thead><tbody>' +
      people.map(p => '<tr><td><span class="role-pill' + (p.role === '负责人' ? ' lead' : '') + '">' + p.role + '</span></td>' +
        '<td class="div-name">' + esc(p.name) + '</td>' +
        '<td><input type="text" class="div-input" data-div-name="' + esc(p.name) + '" data-div-role="' + p.role + '" maxlength="120" value="' + esc(dutyMap.get(p.name) || '') + '" placeholder="' + (p.role === '负责人' ? '如：统筹推进、方案设计与核心开发' : '如：数据整理、流程搭建或测试验证') + '"></td></tr>').join('') +
      '</tbody></table>';
  };
  if (divisionWrap) {
    divisionWrap.addEventListener('input', e => {
      const inp = e.target.closest('.div-input');
      if (inp) {
        dutyMap.set(inp.dataset.divName, inp.value);
        if (getDivisionPeople().every(p => (dutyMap.get(p.name) || '').trim())) clearFieldErr('divisions');
      }
    });
  }

  /* 2. 项目负责人（单选 Combobox） */
  let memberCb = null;
  const leaderCb = mountCombobox($('#leaderCb'), {
    multi: false,
    maxLen: 20,
    initial: initLeader,
    placeholder: '点击选择负责人，或输入姓名搜索 / 新增',
    load: loadPeople,
    onChange: vals => {
      const lead = vals[0] || '';
      leaderVal.value = lead;
      if (lead) clearFieldErr('leader');
      if (lead && memberCb) {
        const curM = memberCb.getValues();
        if (curM.includes(lead)) {
          memberCb.setValues(curM.filter(x => x !== lead));
          toast('已将「' + lead + '」从项目组员移至项目负责人');
        }
      }
      renderDivisions();
    },
    onCreate: name => persistCustom('person', name)
  });

  /* 3. 项目组员（多选 Combobox，自动排除项目负责人） */
  const initMembersClean = initMembers.filter(m => !initLeader.includes(m));
  memberCb = mountCombobox($('#memberCb'), {
    multi: true,
    maxLen: 20,
    initial: initMembersClean,
    placeholder: '点击选择组员，或输入姓名搜索 / 新增',
    load: async q => {
      const lead = (leaderVal.value || '').trim().toLowerCase();
      const list = await loadPeople(q);
      return lead ? list.filter(it => String(it.value || '').trim().toLowerCase() !== lead) : list;
    },
    isBlocked: q => {
      const lead = (leaderVal.value || '').trim().toLowerCase();
      return !!(lead && String(q || '').trim().toLowerCase() === lead);
    },
    canAdd: v => {
      const lead = (leaderVal.value || '').trim().toLowerCase();
      if (lead && String(v || '').trim().toLowerCase() === lead) {
        toast('项目负责人不能重复加入项目组员');
        return false;
      }
      return true;
    },
    onChange: vals => { mVal.value = vals.join(','); if (vals.length) clearFieldErr('members'); renderDivisions(); },
    onCreate: name => persistCustom('person', name)
  });
  renderDivisions();
  const commitTypedDept = () => {
    const inp = $('#deptCb .cb-input');
    const typed = inp ? inp.value.trim().slice(0, 40) : '';
    if (typed) {
      const cur = deptCb.getValues();
      if (!cur.includes(typed)) {
        const isNew = !allDepts.includes(typed);
        deptCb.setValues([...cur, typed]);
        if (isNew) { allDepts.unshift(typed); persistCustom('dept', typed); }
      }
      inp.value = '';
    }
  };
  const commitTypedLeader = () => {
    if (!leaderVal.value.trim()) {
      const inp = $('#leaderCb .cb-input');
      const typed = inp ? inp.value.trim().slice(0, 20) : '';
      if (typed) { leaderCb.setValues([typed]); persistCustom('person', typed); inp.value = ''; }
    }
  };
  const commitTypedMembers = () => {
    const inp = $('#memberCb .cb-input');
    const typed = inp ? inp.value.trim().slice(0, 20) : '';
    if (typed) {
      const cur = memberCb.getValues();
      const lead = (leaderVal.value || '').trim().toLowerCase();
      if (lead && typed.toLowerCase() === lead) { toast('项目负责人不能重复加入项目组员'); }
      else if (!cur.includes(typed)) { memberCb.setValues([...cur, typed]); persistCustom('person', typed); }
      inp.value = '';
    }
  };
  /* 作品附件：横版选择文件，任意类型≤30MB */
  document.querySelectorAll('.up-trigger').forEach(b => b.addEventListener('click', () => { const t = document.getElementById(b.dataset.target); if (t) { t.value = ''; t.click(); } }));
  const attList = $('#attList'), attFile = $('#attFile');
  const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
  const renderAtts = () => {
    attList.innerHTML = atts.map(a => '<span class="chip">' + esc(a.name) + '（' + fmtSize(a.size) + '）<button type="button" data-rma="' + a.id + '" aria-label="移除">×</button></span>').join('');
    const an = $('#attName');
    if (an) an.textContent = atts.length ? ('已上传 ' + atts.length + ' 个附件') : '';
    if (atts.length) clearFieldErr('attachments');
  };
  renderAtts();
  attList.addEventListener('click', e => { const b = e.target.closest('[data-rma]'); if (!b) return; const i = atts.findIndex(a => a.id === b.dataset.rma); if (i > -1) atts.splice(i, 1); renderAtts(); });
  if (attFile) attFile.addEventListener('change', async () => {
    const f = attFile.files[0]; if (!f) return;
    if (f.size > 30 * 1024 * 1024) { toast('附件需≤30MB'); attFile.value = ''; return; }
    if (atts.length >= 5) { toast('最多5个附件'); attFile.value = ''; return; }
    try {
      const data = await new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(String(rd.result).split(',')[1]); rd.onerror = () => rej(new Error('文件读取失败')); rd.readAsDataURL(f); });
      const r = await api('/api/attach', { method: 'POST', body: JSON.stringify({ name: f.name, data }) });
      atts.push({ id: r.id, name: r.name, size: r.size });
      renderAtts(); attFile.value = '';
      toast('附件已上传：' + f.name);
      scheduleDraftSave();
    } catch (e) { toast(e.message); }
  });
  const file = $('#coverFile'), prev = $('#coverPreview'), img = $('#coverImg');
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) { toast('封面需为图片（png/jpg/webp），不能上传视频'); file.value = ''; return; }
    if (f.size > 10 * 1024 * 1024) { toast('封面图需≤10MB'); file.value = ''; return; }
    $('#coverName').textContent = '上传中…';
    try {
      const resp = await demoMedia('/api/cover', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': f.type || 'image/png' }, body: f });
      const r = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(r.error || ('上传失败 ' + resp.status));
      coverUrl = r.url; img.src = coverUrl; prev.style.display = 'block';
      $('#coverName').textContent = '已原画上传：' + f.name;
      clearFieldErr('cover');
      toast('封面已原画上传');
      scheduleDraftSave();
    } catch (e) { $('#coverName').textContent = ''; toast(e.message); file.value = ''; }
  });
  const videoFile = $('#videoFile'), videoPrev = $('#videoPrev'), videoPreview = $('#videoPreview');
  if (videoFile) videoFile.addEventListener('change', async () => {
    const f = videoFile.files[0]; if (!f) return;
    if (!/^video\//.test(f.type)) { toast('请上传视频文件（mp4/webm/mov）'); videoFile.value = ''; return; }
    if (f.size > 20 * 1024 * 1024) { toast('视频需≤20MB（更大视频可传钉盘后附链接）'); videoFile.value = ''; return; }
    $('#videoName').textContent = '上传中…';
    try {
      const resp = await demoMedia('/api/video', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': f.type || 'video/mp4' }, body: f });
      const r = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(r.error || ('上传失败 ' + resp.status));
      videoUrl = r.url; videoPrev.src = videoUrl; videoPrev.muted = false; videoPrev.volume = 1; videoPreview.style.display = 'block';
      $('#videoName').textContent = '已上传：' + f.name;
      toast('视频已上传');
      scheduleDraftSave();
    } catch (e) { $('#videoName').textContent = ''; toast(e.message); }
  });
  document.querySelectorAll('#workForm textarea').forEach(t => { const grow = () => { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight, 100) + 'px'; }; t.addEventListener('input', grow); grow(); });
  const syncRichAll = () => {
    const errs = {};
    document.querySelectorAll('#workForm .rt-ed').forEach(ed => {
      const name = ed.dataset.name, max = Number(ed.dataset.max || 2000), req = ed.dataset.req === '1';
      const cleaned = cleanRichClient(ed.innerHTML);
      const hid = ed.parentElement.querySelector('input[name="' + name + '"]');
      if (hid) hid.value = cleaned;
      const len = (ed.innerText || '').replace(/\u00a0/g, ' ').trim().length;
      const cnt = ed.parentElement.querySelector('[data-count-for="' + name + '"]');
      if (cnt) { cnt.textContent = len + ' / ' + max; cnt.classList.toggle('over', len > max); }
      const label = name === 'desc' ? '作品描述' : '预期价值';
      if (req && !len) errs[name] = '请填写' + label;
      else if (len > max) errs[name] = label + '超过 ' + max + ' 字上限';
      else clearFieldErr(name);
    });
    return errs;
  };
  const closeRtPops = () => document.querySelectorAll('#workForm .rt-pop.open').forEach(p => p.classList.remove('open'));
  const hasSelectionIn = ed => {
    const sel = window.getSelection();
    return sel && !sel.isCollapsed && sel.rangeCount > 0 && ed.contains(sel.anchorNode) && sel.toString().trim().length > 0;
  };
  const updateRtActive = ed => {
    const bar = ed && ed.parentElement && ed.parentElement.querySelector('.rt-bar');
    if (!bar) return;
    bar.querySelectorAll('.rt-btn[data-cmd]').forEach(b => {
      try { b.classList.toggle('active', !!document.queryCommandState(b.dataset.cmd)); } catch {}
    });
  };
  document.querySelectorAll('#workForm .rt-ed').forEach(ed => {
    ed.addEventListener('input', () => { syncRichAll(); updateRtActive(ed); });
    ed.addEventListener('blur', syncRichAll);
    ed.addEventListener('keyup', () => updateRtActive(ed));
    ed.addEventListener('mouseup', () => updateRtActive(ed));
    ed.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        const sel = window.getSelection();
        const node = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode) : null;
        if (node && node.closest && node.closest('h3,h4')) {
          setTimeout(() => { document.execCommand('formatBlock', false, 'p'); syncRichAll(); updateRtActive(ed); }, 0);
        }
      }
    });
    ed.addEventListener('paste', e => {
      const html = e.clipboardData && e.clipboardData.getData('text/html');
      if (html) { e.preventDefault(); document.execCommand('insertHTML', false, cleanRichClient(html)); syncRichAll(); }
    });
  });
  document.querySelectorAll('#workForm .rt-btn[data-cmd]').forEach(btn => {
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', () => {
      closeRtPops();
      const wrap = btn.closest('.rt-wrap'), ed = wrap && wrap.querySelector('.rt-ed');
      if (!ed) return;
      if (btn.dataset.sel === '1' && !hasSelectionIn(ed)) { toast('请先选中要设置样式的文字'); return; }
      ed.focus();
      document.execCommand(btn.dataset.cmd, false, btn.dataset.arg || null);
      syncRichAll();
      updateRtActive(ed);
    });
  });
  document.querySelectorAll('#workForm .rt-pop-btn').forEach(btn => {
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const pop = btn.parentElement.querySelector('.rt-pop');
      const wasOpen = pop && pop.classList.contains('open');
      closeRtPops();
      if (pop && !wasOpen) pop.classList.add('open');
    });
  });
  document.querySelectorAll('#workForm .rt-swatch').forEach(btn => {
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', () => {
      const wrap = btn.closest('.rt-wrap'), ed = wrap && wrap.querySelector('.rt-ed');
      closeRtPops();
      if (!ed) return;
      if (!hasSelectionIn(ed)) { toast('请先选中要变色的文字'); return; }
      ed.focus();
      document.execCommand('foreColor', false, btn.dataset.color);
      syncRichAll();
    });
  });
  document.querySelectorAll('#workForm .rt-tbl-opt').forEach(btn => {
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', () => {
      const wrap = btn.closest('.rt-wrap'), ed = wrap && wrap.querySelector('.rt-ed');
      closeRtPops();
      if (!ed) return;
      const [rows, cols] = btn.dataset.tbl.split('x').map(Number);
      let h = '<table><thead><tr>' + Array.from({ length: cols }, (_, i) => '<th>列' + (i + 1) + '</th>').join('') + '</tr></thead><tbody>';
      for (let r = 1; r < rows; r++) h += '<tr>' + Array.from({ length: cols }, () => '<td>内容</td>').join('') + '</tr>';
      h += '</tbody></table><p><br></p>';
      ed.focus();
      document.execCommand('insertHTML', false, h);
      syncRichAll();
    });
  });
  document.querySelectorAll('#workForm .rt-em').forEach(btn => {
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', () => {
      const wrap = btn.closest('.rt-wrap'), ed = wrap && wrap.querySelector('.rt-ed');
      closeRtPops();
      if (!ed) return;
      ed.focus();
      document.execCommand('insertText', false, btn.dataset.em);
      syncRichAll();
    });
  });
  document.addEventListener('click', closeRtPops, { once: false });
  syncRichAll();
  const clearOnInteract = e => {
    const box = e.target && e.target.closest && e.target.closest('[data-field]');
    if (!box || !box.classList.contains('is-invalid')) return;
    const k = box.dataset.field;
    if (k === 'confirm') { if (e.target.checked) clearFieldErr('confirm'); return; }
    if (k === 'title' || k === 'team' || k === 'summary' || k === 'group' || k === 'attType') {
      if (String(e.target.value || '').trim()) clearFieldErr(k);
    }
  };
  form.addEventListener('input', clearOnInteract);
  form.addEventListener('change', clearOnInteract);
  let draftTimer = null;
  const saveDraftNow = silent => {
    if (w) return;
    syncRichAll();
    const fd = new FormData(form);
    const divisions = getDivisionPeople().map(p => ({ role: p.role, name: p.name, duty: (dutyMap.get(p.name) || '').trim() }));
    const data = {
      title: String(fd.get('title') || ''),
      team: String(fd.get('team') || ''),
      company: String(fd.get('company') || ''),
      group: String(fd.get('group') || ''),
      dept: String(deptVal.value || ''),
      leader: String(leaderVal.value || ''),
      members: String(mVal.value || '').split(',').map(s => s.trim()).filter(Boolean),
      divisions,
      summary: String(fd.get('summary') || ''),
      desc: String(fd.get('desc') || ''),
      value: String(fd.get('value') || ''),
      attType: String(fd.get('attType') || ''),
      cover: demoMediaId(coverUrl),
      video: demoMediaId(videoUrl),
      atts: atts.slice(),
      confirm: fd.get('confirm') === 'on',
      savedAt: Date.now()
    };
    const hasContent = Boolean(data.title.trim() || data.team.trim() || data.group || data.dept || data.leader || data.members.length || data.summary.trim() || richPlain(data.desc) || richPlain(data.value) || data.attType || data.cover || data.video || data.atts.length);
    if (!hasContent) {
      if (!silent) toast('还没有填写内容，无需暂存');
      return;
    }
    try {
      localStorage.setItem(submitDraftKey(), JSON.stringify(data));
      const bar = $('#draftBar'), st = $('#draftStatusText');
      if (bar) bar.style.display = 'flex';
      if (st) st.textContent = '已自动缓存于 ' + new Date(data.savedAt).toLocaleTimeString('zh-CN', { hour12: false }) + '（刷新或关闭页面不会丢失）';
      if (!silent) toast('草稿已暂存到本机，下次进入申报页自动恢复');
    } catch { if (!silent) toast('本地缓存空间不足，暂存失败'); }
  };
  const scheduleDraftSave = () => {
    if (w) return;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => saveDraftNow(true), 450);
  };
  if (!w) {
    form.addEventListener('input', scheduleDraftSave);
    form.addEventListener('change', scheduleDraftSave);
    form.addEventListener('click', e => { if (e.target.closest('.cb-opt,.cb-tag-x,.cb-clear,.rt-btn,.rt-swatch,.rt-tbl-opt,.rt-em,[data-rm-att]')) setTimeout(scheduleDraftSave, 60); });
    const sdBtn = $('#saveDraftBtn');
    if (sdBtn) sdBtn.addEventListener('click', () => saveDraftNow(false));
    const cdBtn = $('#clearDraftBtn');
    if (cdBtn) cdBtn.addEventListener('click', () => {
      if (!confirm('确认清空当前暂存的申报草稿并重新填写？')) return;
      clearSubmitDraft();
      toast('已清空草稿');
      viewSubmit();
    });
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    clearAllErrs();
    commitTypedDept();
    commitTypedLeader();
    commitTypedMembers();
    const rtErrs = syncRichAll();
    const titleInp = form.querySelector('input[name="title"]');
    const teamInp = form.querySelector('input[name="team"]');
    const summaryInp = form.querySelector('input[name="summary"]');
    const descEd = form.querySelector('.rt-ed[data-name="desc"]');
    const valEd = form.querySelector('.rt-ed[data-name="value"]');
    const attTypeSel = $('#attType');
    const attBtn = form.querySelector('[data-field="attachments"] .up-trigger');
    const coverBtn = form.querySelector('[data-field="cover"] .up-trigger');
    const confirmInp = form.querySelector('input[name="confirm"]');
    const errors = [];
    if (!titleInp || !titleInp.value.trim()) errors.push({ key: 'title', msg: '请填写作品名', focus: () => titleInp && titleInp.focus({ preventScroll: true }) });
    if (!teamInp || !teamInp.value.trim()) errors.push({ key: 'team', msg: '请填写队伍名', focus: () => teamInp && teamInp.focus({ preventScroll: true }) });
    if (!gs || !gs.value.trim()) errors.push({ key: 'group', msg: '请选择组别', focus: () => gs && gs.focus({ preventScroll: true }) });
    if (!deptVal.value.trim()) errors.push({ key: 'dept', msg: '请选择或输入参与部门', focus: () => deptCb.focus() });
    if (!leaderVal.value.trim()) errors.push({ key: 'leader', msg: '请选择或输入项目负责人', focus: () => leaderCb.focus() });
    if (!mVal.value.trim()) errors.push({ key: 'members', msg: '请选择或输入项目组员', focus: () => memberCb.focus() });
    const divPeople = getDivisionPeople();
    const missingDiv = divPeople.find(p => !(dutyMap.get(p.name) || '').trim());
    if (missingDiv) {
      errors.push({
        key: 'divisions',
        msg: '请填写「' + missingDiv.name + '」的核心分工',
        focus: () => {
          const badInp = divisionWrap && divisionWrap.querySelector('.div-input[data-div-name="' + CSS.escape(missingDiv.name) + '"]');
          if (badInp) badInp.focus({ preventScroll: true });
        }
      });
    }
    if (!summaryInp || !summaryInp.value.trim()) errors.push({ key: 'summary', msg: '请填写一句话简介', focus: () => summaryInp && summaryInp.focus({ preventScroll: true }) });
    if (rtErrs.desc) errors.push({ key: 'desc', msg: rtErrs.desc, focus: () => descEd && descEd.focus({ preventScroll: true }) });
    if (rtErrs.value) errors.push({ key: 'value', msg: rtErrs.value, focus: () => valEd && valEd.focus({ preventScroll: true }) });
    if (!attTypeSel || !attTypeSel.value.trim()) errors.push({ key: 'attType', msg: '请选择作品附件类型', focus: () => attTypeSel && attTypeSel.focus({ preventScroll: true }) });
    if (!atts.length) errors.push({ key: 'attachments', msg: '请上传作品附件', focus: () => attBtn && attBtn.focus({ preventScroll: true }) });
    const coverFinal = coverUrl;
    if (!coverFinal) errors.push({ key: 'cover', msg: '请上传封面图', focus: () => coverBtn && coverBtn.focus({ preventScroll: true }) });
    if (!w && (!confirmInp || !confirmInp.checked)) errors.push({ key: 'confirm', msg: '请勾选确认声明', focus: () => confirmInp && confirmInp.focus({ preventScroll: true }) });
    if (errors.length) {
      errors.forEach(item => setFieldErr(item.key, item.msg));
      const first = errors[0];
      const box = fieldBox(first.key);
      if (box) {
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        box.classList.remove('err-shake');
        void box.offsetWidth;
        box.classList.add('err-shake');
      }
      setTimeout(() => { try { first.focus && first.focus(); } catch {} }, 260);
      toast(errors.length === 1 ? first.msg : ('还有 ' + errors.length + ' 项必填未完善：' + first.msg));
      return;
    }
    const fd = new FormData(e.target);
    const divisions = divPeople.map(p => ({ role: p.role, name: p.name, duty: (dutyMap.get(p.name) || '').trim() }));
    const payload = { title: fd.get('title'), team: fd.get('team'), company: fd.get('company'), group: fd.get('group'), dept: fd.get('dept'), leader: fd.get('leader'), members: fd.get('members'), divisions, summary: fd.get('summary'), desc: fd.get('desc'), value: fd.get('value'), attType: fd.get('attType'), cover: coverFinal, video: videoUrl, attachments: atts.map(a => a.id), confirm: fd.get('confirm') === 'on' };
    try {
      if (w) {
        const r = await api('/api/works/' + w.id, { method: 'PUT', body: JSON.stringify(payload) });
        if (r && r.resubmitted) { state.myWorksTab = 'pending'; toast('已重新提交审核，等待管理员审批'); }
        else toast('修改已保存');
        const ret = sessionStorage.getItem('lh_edit_from') || '#/myworks'; sessionStorage.removeItem('lh_edit_from'); location.hash = ret;
      }
      else { const r = await api('/api/works', { method: 'POST', body: JSON.stringify(payload) }); clearSubmitDraft(); state.myWorksTab = 'pending'; toast('已保存为本地待审核作品（编号 ' + r.code + '）'); location.hash = '#/myworks'; }
    } catch (err) { if (err.status === 401) needLogin(); else toast(err.message); }
  });
}
function viewSubmit() {
  const draft = readSubmitDraft();
  const savedLabel = draft && draft.savedAt
    ? '已为你恢复上次未提交的草稿（保存于 ' + new Date(draft.savedAt).toLocaleString('zh-CN') + '）'
    : '填写过程自动缓存到本机，刷新或关闭页面不会丢失';
  app.innerHTML = '<div class="form-card"><h1>申报作品</h1><p class="hint">提交后进入待审核状态，管理员审核通过后出现在作品广场并开放点赞。截止前可修改重新提交。</p>' +
    '<div class="draft-bar" id="draftBar"' + (draft ? '' : ' style="display:none"') + '><span id="draftStatusText">' + esc(savedLabel) + '</span><button type="button" class="btn btn-sm" id="clearDraftBtn">清空草稿重填</button></div>' +
    workFormHtml(null, draft) + '</div>';
  bindWorkForm(null, draft);
}
function viewEdit(w) {
  const isRej = w.status === 'rejected';
  app.innerHTML = '<div class="form-card"><h1>' + (isRej ? '修改并重新提交作品' : '编辑作品') + '</h1><p class="hint">' + esc(w.code) + (isRej ? ' · 该作品已被驳回，修改完善后点击下方按钮将重新提交审核。' : ' · 修改后即时生效（已发布作品保持发布状态）。') + '</p>' + workFormHtml(w) + '</div>';
  bindWorkForm(w);
}
function viewMyWorks(list) {
  if (Array.isArray(list)) state.myWorks = list;
  const all = state.myWorks || [];
  const published = all.filter(w => w.status === 'approved');
  const unfinished = all.filter(w => w.status !== 'approved').sort((a, b) => (a.status === 'rejected' ? 0 : 1) - (b.status === 'rejected' ? 0 : 1) || (b.order - a.order));
  const rejCount = unfinished.filter(w => w.status === 'rejected').length;
  if (!state.myWorksTab) state.myWorksTab = (!published.length && unfinished.length) ? 'pending' : 'published';
  const tab = state.myWorksTab;
  const shown = tab === 'published' ? published : unfinished;
  const st = { approved: '<span class="badge green">已发布</span>', pending: '<span class="badge warn">待审核</span>', rejected: '<span class="badge red">已驳回</span>' };
  const tabsHtml = '<div class="admin-tabs myworks-tabs">' +
    '<button type="button" data-act="mwTab" data-v="published" class="' + (tab === 'published' ? 'active' : '') + '"><span class="tab-dot published"></span>已发布（' + published.length + '）</button>' +
    '<button type="button" data-act="mwTab" data-v="pending" class="' + (tab === 'pending' ? 'active' : '') + '"><span class="tab-dot ' + (rejCount ? 'rejected' : 'pending') + '"></span>未发布 / 待处理（' + unfinished.length + '）' + (rejCount ? '<span class="tab-sub-rej">' + rejCount + ' 待重提</span>' : '') + '</button></div>';
  const rowsHtml = shown.length ? shown.map(w => {
    const isRej = w.status === 'rejected';
    const editBtn = w.canEdit === false
      ? '<span class="hint">已截止</span>'
      : '<button class="btn btn-sm' + (isRej ? ' btn-primary' : '') + '" data-act="edit" data-id="' + w.id + '">' + (isRej ? '编辑并重提' : '编辑') + '</button>';
    return '<div class="admin-row mywork-row st-' + esc(w.status) + ' reveal">' +
      (w.cover ? '<div class="mywork-thumb"><img src="' + esc(w.cover) + '" alt="' + esc(w.title) + '" data-ph="code" data-code="' + esc(w.code) + '"><span>' + esc(w.code) + '</span></div>' : '<div class="code">' + esc(w.code) + '</div>') +
      '<div><h3>' + esc(w.title) + ' ' + (st[w.status] || '') + '</h3><div class="meta">' + esc(w.team) + ' · ' + esc(w.leader) + ' · ' + w.likes + ' 赞' + (isRej ? ' · 修改保存后可重新提交审核' : '') + '</div></div>' +
      '<div class="ops">' + editBtn +
      '<button class="btn btn-sm" data-act="open" data-id="' + w.id + '" data-from="#/myworks">查看</button>' +
      (w.canDelete ? '<button class="btn btn-sm btn-danger" data-act="selfDel" data-id="' + w.id + '" data-code="' + esc(w.code) + '" data-title="' + esc(w.title) + '" data-likes="' + (w.likes || 0) + '">删除</button>' : '') + '</div></div>';
  }).join('')
    : '<div class="empty">' + (tab === 'published'
      ? (all.length ? '暂无已发布作品，可切换到「未发布 / 待处理」查看审核进度。' : '你还没有申报作品。' + (canSubmitNow() ? '<a class="btn btn-primary" href="#/submit" style="margin-left:10px">＋ 申报作品</a>' : ''))
      : '暂无待审核或已驳回的作品。' + (canSubmitNow() ? '<a class="btn btn-primary" href="#/submit" style="margin-left:10px">＋ 申报作品</a>' : '')) + '</div>';
  const hasDraft = !!readSubmitDraft();
  const submitBtnLabel = hasDraft ? '＋ 继续填写草稿' : '＋ 申报作品';
  app.innerHTML = '<div class="section-head"><h2>我的作品</h2><span class="myworks-head-meta">审核通过后开放点赞 · 已驳回作品可修改后重新提交' + (canSubmitNow() ? '<a class="btn btn-primary btn-sm" href="#/submit">' + submitBtnLabel + '</a>' : '') + '</span></div>' +
    tabsHtml + rowsHtml;
  afterRender();
}
function viewMyVotes(votes) {
  app.innerHTML = '<div class="section-head"><h2>我的投票</h2><span>今日剩余 ' + state.remaining + ' 票 · 当日可撤回</span></div>' +
    (votes.length ? '<div class="board board-wrap reveal"><table class="votes-table"><caption>我的投票记录</caption><thead><tr><th>作品</th><th>状态</th><th style="text-align:right">操作</th></tr></thead><tbody>' +
      votes.map(v => '<tr><td class="t">' + esc(v.title) + '</td><td class="date">' + (v.today ? ' <span class="badge green">今日</span>' : '') + '</td>' +
        '<td class="ops" style="text-align:right">' + (v.today ? '<button class="btn btn-sm btn-danger" data-act="unvote" data-id="' + v.workId + '">撤回</button>' : '<span class="hint">已过期</span>') + '</td></tr>').join('') +
      '</tbody></table></div>' : '<div class="empty">还没有投票记录。去作品广场为喜欢的作品点赞。</div>');
  afterRender();
}
function viewRules() {
  const TL = [
    ['宣传启动', '完成报名表与组队名单。'],
    ['选题确认', '确认参赛选题并输出选题书。'],
    ['小组开发 / 打磨方案', '各小组持续开发打磨，每周完成中期检查与进展汇报。'],
    ['初版提交与评审', '提交初版作品材料，完成评审并公布入围名单。'],
    ['优化方案，路演排练', '完成方案优化与路演排练，定稿终版 PPT 演示材料。'],
    ['现场路演与颁奖总结', '现场路演打分、公布获奖名单并归档优秀方案。']
  ];
  const tlHtml = TL.map((x, i) => {
    return '<div class="tl-item" style="animation-delay:' + (i * 0.06) + 's"><h3>' + x[0] + '</h3><p>' + x[1] + '</p></div>';
  }).join('');
  app.innerHTML = '<div class="rules-wrap">' +
    '<div class="rules-hero reveal"><div class="kicker">RULES &amp; TIMELINE</div><h1>大赛规则</h1>' +
    '</div>' +
    '<div class="rule-block reveal"><h2>大赛流程 <span class="en">TIMELINE</span></h2><div class="timeline">' + tlHtml + '</div></div>' +
    '<div class="rule-block reveal"><h2>投票规则 <span class="en">VOTING</span></h2><div class="rule-kpis">' +
    [['3 票 / 天', '全员可投', '同作品每日限 1 票，当日可撤'],
     ['前 20 名', '晋级决赛', '按累计有效赞实时排名'],
     ['严禁刷票', '公平监督', '查实异常取消参赛资格']].map((x, i) => '<div class="rule-kpi" style="animation-delay:' + (i * 0.07) + 's"><strong>' + x[0] + '</strong><span>' + x[1] + '</span><p>' + x[2] + '</p></div>').join('') + '</div></div>' +
    '<div class="rule-block reveal"><h2>评分标准 <span class="en">SCORING</span></h2><div class="board board-wrap"><table class="score-table wide"><caption>决赛评分维度与权重</caption><thead><tr><th>评分维度</th><th>权重</th><th>评分要点</th><th>满分</th></tr></thead><tbody>' +
    [['业务价值', '30%', '是否解决实际业务痛点，是否具有推广价值和可量化收益', '30分'],
     ['AI应用深度', '25%', 'Prompt设计复杂度、AI工具运用程度及创新性', '25分'],
     ['作品质量', '25%', '内容完整性、专业准确性、视觉美观度或逻辑严谨性', '25分'],
     ['可复制性', '10%', '是否可被其他同事快速复制推广，方法是否可泛化', '10分'],
     ['现场表现', '10%', '路演表达清晰度、时间控制、答辩质量', '10分']].map(r => '<tr><td class="t">' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>').join('') + '</tbody></table></div></div>' +
    '<div class="rule-block reveal"><h2>参赛与作品要求 <span class="en">ENTRY</span></h2><div class="rule-cards cols-3">' +
    [['01', '创作方向', '结合真实业务场景，借助 AI 工具产出实用、可复用的解决方案。'],
     ['02', '提交材料', '作品文件（单文件 ≤ 50MB）、AI 工具与核心 Prompt、场景说明及原创声明。'],
     ['03', '赛制安排']].map((x, i) => '<div class="rule-card" style="animation-delay:' + (i * 0.07) + 's"><span class="rc-no">' + x[0] + '</span><h3>' + x[1] + '</h3><p>' + x[2] + '</p></div>').join('') + '</div></div>' +
    '<div class="rule-block reveal"><h2>决赛与评委 <span class="en">FINAL</span></h2><div class="rule-cards cols-3">' +
    [['7 人评委团', '公司高管、部门负责人及外部 AI 专家独立打分，去最高与最低分取均值。'],
     ['路演规范', 'PPT 不超 10 页，鼓励现场实操演示，抽签确定路演顺序。'],
     ['回避与透明', '直属汇报或亲属关系评委须回避；最终得分现场公布并全程录像。']].map((x, i) => '<div class="rule-card" style="animation-delay:' + (i * 0.07) + 's"><h3>' + x[0] + '</h3><p>' + x[1] + '</p></div>').join('') + '</div></div>' +
    '<div class="rule-block reveal"><h2>注意事项 <span class="en">NOTICE</span></h2><div class="rule-cards cols-2">' +
    [['数据安全', '严禁向公共 AI 工具输入公司机密数据、客户信息与商业秘密。'],
     ['版权与内容合规', '外部素材须获授权并注明来源，确保作品内容积极健康、无敏感信息。'],
     ['内部展示复用', '组委会有权将参赛作品用于公司内部宣传、展示与培训。'],
     ['最终解释权', '本大赛最终解释权归AI 大赛组委会所有。']].map((x, i) => '<div class="rule-card slim" style="animation-delay:' + (i * 0.06) + 's"><h3>' + x[0] + '</h3><p>' + x[1] + '</p></div>').join('') + '</div></div>' +
    '</div>';
  afterRender();
}
function viewAdmin() {
  const pending = state.adminWorks.filter(w => w.status === 'pending');
  const tab = state.adminTab;
  const AS = state.adminSettings || state.settings;
  let bodyHtml = '';
  if (tab === 'review') {
    const sel = state.sel.review;
    const validIds = new Set(pending.map(w => w.id));
    [...sel].forEach(id => { if (!validIds.has(id)) sel.delete(id); });
    const bar = pending.length
      ? '<div class="admin-batchbar"><span class="batch-cnt">已选 ' + sel.size + ' / ' + pending.length + '</span>' +
        '<button class="btn btn-sm" data-act="selAll" data-scope="review">全选</button>' +
        '<button class="btn btn-sm" data-act="selNone" data-scope="review">清空</button>' +
        '<button class="btn btn-sm btn-primary" data-act="batchWorks" data-scope="review" data-v="approved"' + (sel.size ? '' : ' disabled') + '>批量通过发布</button>' +
        '<button class="btn btn-sm btn-danger" data-act="batchWorks" data-scope="review" data-v="rejected"' + (sel.size ? '' : ' disabled') + '>批量驳回</button>' +
        '<button class="btn btn-sm btn-danger" data-act="batchWorks" data-scope="review" data-v="delete"' + (sel.size ? '' : ' disabled') + '>批量删除</button></div>' : '';
    bodyHtml = bar + (pending.length ? pending.map(w => adminRow(w, true)).join('') : '<div class="empty">没有待审核作品</div>');
  }
  else if (tab === 'works') {
    const ws = [...state.adminWorks].sort((a, b) => state.adminSort === 'hot' ? (b.likes - a.likes) || (a.createdAt - b.createdAt) : (b.order - a.order));
    const sel = state.sel.works;
    const validIds = new Set(ws.map(w => w.id));
    [...sel].forEach(id => { if (!validIds.has(id)) sel.delete(id); });
    const bar = ws.length
      ? '<div class="admin-batchbar"><span class="batch-cnt">已选 ' + sel.size + ' / ' + ws.length + '</span>' +
        '<button class="btn btn-sm" data-act="selAll" data-scope="works">全选</button>' +
        '<button class="btn btn-sm" data-act="selStatus" data-scope="works" data-v="pending">选待审核</button>' +
        '<button class="btn btn-sm" data-act="selStatus" data-scope="works" data-v="approved">选已发布</button>' +
        '<button class="btn btn-sm" data-act="selNone" data-scope="works">清空</button>' +
        '<button class="btn btn-sm btn-primary" data-act="batchWorks" data-scope="works" data-v="approved"' + (sel.size ? '' : ' disabled') + '>批量发布</button>' +
        '<button class="btn btn-sm" data-act="batchWorks" data-scope="works" data-v="pending"' + (sel.size ? '' : ' disabled') + '>批量下架</button>' +
        '<button class="btn btn-sm" data-act="batchWorks" data-scope="works" data-v="finalist_on"' + (sel.size ? '' : ' disabled') + '>批量晋级</button>' +
        '<button class="btn btn-sm" data-act="batchWorks" data-scope="works" data-v="finalist_off"' + (sel.size ? '' : ' disabled') + '>取消晋级</button>' +
        '<button class="btn btn-sm btn-danger" data-act="batchWorks" data-scope="works" data-v="delete"' + (sel.size ? '' : ' disabled') + '>批量删除</button></div>' : '';
    bodyHtml = '<div class="admin-sortbar"><span class="hint">排序</span><button class="btn btn-sm' + (state.adminSort === 'hot' ? ' btn-primary' : '') + '" data-act="adminSort" data-v="hot">按点赞量</button><button class="btn btn-sm' + (state.adminSort === 'new' ? ' btn-primary' : '') + '" data-act="adminSort" data-v="new">按时间</button></div>' +
      bar + (ws.length ? ws.map(w => adminRow(w, false)).join('') : '<div class="empty">暂无作品</div>');
  }
  else if (tab === 'users') {
    const sel = state.sel.users;
    const validIds = new Set(state.adminUsers.filter(u => !state.me || u.id !== state.me.id).map(u => u.id));
    [...sel].forEach(id => { if (!validIds.has(id)) sel.delete(id); });
    bodyHtml =
      '<div class="panel reveal" style="margin-bottom:16px"><h2>新增账号</h2><form id="addUserForm" class="add-user-form">' +
      '<div class="field" style="margin:0"><label>姓名</label><input name="name" maxlength="20" required></div>' +
      '<div class="field" style="margin:0"><label>密码（≥8位两类）</label><input name="password" minlength="8" required></div>' +
      '<select name="role"><option value="member">成员</option><option value="admin">管理员</option></select>' +
      '<button class="btn btn-primary">创建</button></form></div>' +
      '<div class="admin-filterbar">' +
      '<input id="userSearchInput" placeholder="搜索账号姓名…" value="' + esc(state.userQ || '') + '">' +
      '<select id="userRoleFilter"><option value="all"' + (state.userRole === 'all' ? ' selected' : '') + '>全部角色</option><option value="admin"' + (state.userRole === 'admin' ? ' selected' : '') + '>仅管理员</option><option value="member"' + (state.userRole === 'member' ? ' selected' : '') + '>仅成员</option></select>' +
      '<span class="hint" id="userFilterCount"></span></div>' +
      '<div class="admin-batchbar" id="userBatchBar"></div>' +
      '<div class="board board-wrap"><table class="wide users-table"><caption>账号列表</caption><thead><tr><th style="width:42px">选</th><th style="width:140px">姓名</th><th style="width:110px">角色</th><th style="width:100px">累计投票</th><th style="width:130px">注册时间</th><th style="text-align:right">操作</th></tr></thead><tbody id="userTableBody"></tbody></table></div>';
  }
  else if (tab === 'audit') {
    const cats = [['all', '全部'], ['auth', '登录与账号'], ['work', '作品申报与编辑'], ['review', '审核与删除'], ['vote', '投票记录'], ['config', '字段与设置']];
    bodyHtml =
      '<div class="audit-toolbar">' +
      '<div class="audit-cats">' + cats.map(c => '<button type="button" class="btn btn-sm' + (state.auditCat === c[0] ? ' btn-primary' : '') + '" data-act="auditCat" data-v="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>' +
      '<div class="audit-search-row"><input id="auditSearchInput" placeholder="搜索操作人 / 操作 / 对象 / IP…" value="' + esc(state.auditQ || '') + '">' +
      '<span class="hint" id="auditFilterCount"></span>' +
      '<button type="button" class="btn btn-sm" data-act="exportAuditCsv">导出审计 CSV</button></div></div>' +
      '<div class="board board-wrap"><table class="wide audit-table"><caption>审计日志（最近500条）</caption><thead><tr><th style="width:168px">时间</th><th style="width:118px">类型</th><th style="width:104px">操作人</th><th style="width:148px">操作</th><th>对象</th><th style="width:128px">IP</th></tr></thead><tbody id="auditTableBody"></tbody></table></div>';
  }
  else if (tab === 'custom') {
    const F = state.fields || { depts: [], people: [] };
    bodyHtml =
      '<div class="panel" style="margin-bottom:16px"><h2>部门字段（共 ' + F.depts.length + '）</h2>' +
      '<form id="addDeptForm" class="inline-add-form"><input name="name" maxlength="40" required placeholder="新部门名称"><button class="btn btn-primary">新增</button></form>' +
      '<details class="batch-import-box"><summary style="cursor:pointer;font-size:13px;font-weight:700">批量导入部门（每行一个名称）</summary><textarea id="batchDeptInput" placeholder="制造一部&#10;品质管理部&#10;供应链中心"></textarea><button type="button" class="btn btn-sm btn-primary" data-act="batchAddField" data-type="dept">批量新增部门</button></details>' +
      '<input id="fieldSearchDept" placeholder="搜索部门名称" value="' + esc(state.fieldQ.dept) + '" style="margin-top:10px;width:100%;max-width:420px;border:1px solid var(--field-border);border-radius:10px;padding:10px 12px">' +
      '<div class="admin-batchbar" style="margin-top:10px" id="deptBatchBar"></div>' +
      '<div class="board board-wrap" style="margin-top:8px"><table class="stack"><thead><tr><th style="width:42px">选</th><th>部门名称</th><th style="text-align:right;width:160px">操作</th></tr></thead><tbody id="deptTableBody"></tbody></table></div>' +
      '<div class="field-pager" id="deptPager"></div></div>' +
      '<div class="panel"><h2>人员字段（共 ' + F.people.length + '）</h2>' +
      '<form id="addPersonForm" class="inline-add-form"><input name="name" maxlength="20" required placeholder="新人员姓名"><button class="btn btn-primary">新增</button></form>' +
      '<details class="batch-import-box"><summary style="cursor:pointer;font-size:13px;font-weight:700">批量导入人员（每行一个姓名）</summary><textarea id="batchPersonInput" placeholder="张三&#10;李四&#10;王五"></textarea><button type="button" class="btn btn-sm btn-primary" data-act="batchAddField" data-type="person">批量新增人员</button></details>' +
      '<input id="fieldSearchPerson" placeholder="搜索姓名 / 部门" value="' + esc(state.fieldQ.person) + '" style="margin-top:10px;width:100%;max-width:420px;border:1px solid var(--field-border);border-radius:10px;padding:10px 12px">' +
      '<div class="admin-batchbar" style="margin-top:10px" id="personBatchBar"></div>' +
      '<div class="board board-wrap" style="margin-top:8px"><table class="stack"><thead><tr><th style="width:42px">选</th><th style="width:140px">姓名</th><th>部门</th><th style="text-align:right;width:160px">操作</th></tr></thead><tbody id="personTableBody"></tbody></table></div>' +
      '<div class="field-pager" id="personPager"></div></div>';
  }
  else bodyHtml = '<div class="settings-grid">' +
    '<div class="panel"><h2>赛事设置</h2>' +
    '<div class="field"><label>页面标题</label><input id="setTitle" maxlength="60" value="' + esc(AS.title) + '"></div>' +
    '<div class="field switch-line"><input type="checkbox" id="setOpen"' + (AS.votingOpen ? ' checked' : '') + '><label for="setOpen" style="margin:0">开放点赞</label></div>' +
    '<div class="field switch-line"><input type="checkbox" id="setRules"' + (AS.showRules ? ' checked' : '') + '><label for="setRules" style="margin:0">显示规则奖项与申报入口（默认隐藏）</label></div>' +
    '<button class="btn btn-primary" data-act="saveSettings">保存设置</button></div>' +
    '<div class="panel"><h2>数据与备份</h2><p class="hint">演示作品 ' + state.demoCount + ' 条。</p>' +
    '<button class="btn btn-danger" data-act="clearDemo"' + (state.demoCount ? '' : ' disabled') + '>一键清空演示数据</button>' +
    '<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="export">导出备份JSON</button><button class="btn" data-act="logoutAll">全部设备下线</button></div>' +
    '<h2 style="margin-top:22px">AI 表格沉淀</h2><p class="hint">同步通道：' + esc(state.syncMode || 'off') + '。配置凭据后自动落表。</p>' +
    '<button class="btn" data-act="syncNow">立即全量沉淀</button></div></div>' +
    '<div class="panel" style="margin-top:16px"><div class="snap-head"><div><h2 style="margin:0 0 4px">操作前状态快照与回滚</h2><p class="hint" style="margin:0">每次删除作品、删除账号、清空演示或修改设置前，服务端自动留存完整状态快照（网页端不可删除）；回滚前亦会自动备份当前状态，并同步还原回收站中的附件与视频。</p></div><button class="btn btn-sm" data-act="refreshSnapshots">刷新快照</button></div>' +
    ((state.snapshots && state.snapshots.length)
      ? '<div class="board board-wrap" style="margin-top:12px"><table class="wide snap-table"><caption>最近 50 份操作前状态快照</caption><thead><tr><th style="width:170px">快照时间</th><th>触发原因（操作前状态）</th><th style="width:100px">操作人</th><th style="width:170px">当时数据量</th><th style="text-align:right;width:130px">操作</th></tr></thead><tbody>' +
        state.snapshots.map(s => '<tr><td class="sn-time">' + new Date(s.at).toLocaleString('zh-CN') + '</td><td class="t sn-reason">' + esc(s.reason) + '</td><td class="sn-actor">' + esc(s.actor) + '</td><td class="sn-meta">' + s.worksCount + ' 作品 · ' + s.votesCount + ' 赞 · ' + s.usersCount + ' 账号</td><td style="text-align:right"><button class="btn btn-sm btn-danger" data-act="rollbackSnap" data-id="' + esc(s.id) + '" data-reason="' + esc(s.reason) + '" data-time="' + esc(new Date(s.at).toLocaleString('zh-CN')) + '" data-meta="' + s.worksCount + ' 作品 / ' + s.votesCount + ' 赞 / ' + s.usersCount + ' 账号">回滚到此状态</button></td></tr>').join('') +
        '</tbody></table></div>'
      : '<div class="empty" style="margin-top:12px">暂无高危操作前快照（发生删除、清空或修改设置时会自动生成）。</div>') +
    '</div>';
  app.innerHTML =
    '<div class="admin-head"><h1>管理后台</h1><div style="display:flex;gap:8px">' +
    '<button class="btn btn-sm" data-act="refreshAdmin">刷新</button></div></div>' +
    '<div class="admin-tabs">' +
    '<button data-act="atab" data-v="review" class="' + (tab === 'review' ? 'active' : '') + '">待审核（' + pending.length + '）</button>' +
    '<button data-act="atab" data-v="works" class="' + (tab === 'works' ? 'active' : '') + '">全部作品（' + state.adminWorks.length + '）</button>' +
    '<button data-act="atab" data-v="users" class="' + (tab === 'users' ? 'active' : '') + '">账号（' + state.adminUsers.length + '）</button>' +
    '<button data-act="atab" data-v="custom" class="' + (tab === 'custom' ? 'active' : '') + '">字段管理</button>' +
    '<button data-act="atab" data-v="audit" class="' + (tab === 'audit' ? 'active' : '') + '">审计</button>' +
    '<button data-act="atab" data-v="settings" class="' + (tab === 'settings' ? 'active' : '') + '">设置</button></div>' + bodyHtml;
  const af = $('#addUserForm');
  if (af) af.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(af);
    try { await api('/api/admin/users', { method: 'POST', body: JSON.stringify({ name: fd.get('name'), password: fd.get('password'), role: fd.get('role') }) }); state.adminUsers = (await api('/api/admin/users')).users; viewAdmin(); toast('账号已创建'); } catch (err) { toast(err.message); }
  });
  const df = $('#addDeptForm');
  if (df) df.addEventListener('submit', async e => { e.preventDefault(); const n = df.name.value.trim(); if (!n) return; try { await api('/api/admin/fields', { method: 'POST', body: JSON.stringify({ type: 'dept', name: n }) }); state.fields = await api('/api/admin/fields'); viewAdmin(); toast('部门字段已新增'); } catch (err) { toast(err.message); } });
  const pf = $('#addPersonForm');
  if (pf) pf.addEventListener('submit', async e => { e.preventDefault(); const n = pf.name.value.trim(); if (!n) return; try { await api('/api/admin/fields', { method: 'POST', body: JSON.stringify({ type: 'person', name: n }) }); state.fields = await api('/api/admin/fields'); viewAdmin(); toast('人员字段已新增'); } catch (err) { toast(err.message); } });
  const sd = $('#fieldSearchDept'), sp = $('#fieldSearchPerson');
  if (sd) sd.addEventListener('input', () => { state.fieldQ.dept = sd.value; state.fieldPage.dept = 1; renderFieldTables(); });
  if (sp) sp.addEventListener('input', () => { state.fieldQ.person = sp.value; state.fieldPage.person = 1; renderFieldTables(); });
  const us = $('#userSearchInput'), ur = $('#userRoleFilter');
  if (us) us.addEventListener('input', () => { state.userQ = us.value; renderUsersTable(); });
  if (ur) ur.addEventListener('change', () => { state.userRole = ur.value; renderUsersTable(); });
  const as = $('#auditSearchInput');
  if (as) as.addEventListener('input', () => { state.auditQ = as.value; renderAuditTable(); });
  if (tab === 'users') renderUsersTable();
  if (tab === 'audit') renderAuditTable();
  if (tab === 'custom') renderFieldTables();
  afterRender();
}
function filteredUsers() {
  const q = (state.userQ || '').trim().toLowerCase();
  const role = state.userRole || 'all';
  return state.adminUsers.filter(u => (role === 'all' || u.role === role) && (!q || String(u.name || '').toLowerCase().includes(q)));
}
function renderUsersTable() {
  const tbody = $('#userTableBody'), bar = $('#userBatchBar'), cnt = $('#userFilterCount');
  if (!tbody) return;
  const list = filteredUsers(), sel = state.sel.users;
  if (cnt) cnt.textContent = '显示 ' + list.length + ' / 共 ' + state.adminUsers.length + ' 个账号';
  if (bar) {
    bar.innerHTML = '<span class="batch-cnt">已选 ' + sel.size + ' 账号</span>' +
      '<button class="btn btn-sm" data-act="selAll" data-scope="users">全选当前（不含本人）</button>' +
      '<button class="btn btn-sm" data-act="selNone" data-scope="users">清空</button>' +
      '<button class="btn btn-sm" data-act="batchUsers" data-v="member"' + (sel.size ? '' : ' disabled') + '>批量设为成员</button>' +
      '<button class="btn btn-sm btn-primary" data-act="batchUsers" data-v="admin"' + (sel.size ? '' : ' disabled') + '>批量设为管理员</button>' +
      '<button class="btn btn-sm btn-danger" data-act="batchUsers" data-v="delete"' + (sel.size ? '' : ' disabled') + '>批量删除</button>';
  }
  tbody.innerHTML = list.length ? list.map(u => {
    const isSelf = state.me && u.id === state.me.id;
    return '<tr><td class="u-chk"><input type="checkbox" class="admin-chk" data-chk="users" data-id="' + u.id + '"' + (sel.has(u.id) ? ' checked' : '') + (isSelf ? ' disabled title="当前登录账号受保护"' : '') + '></td>' +
      '<td class="t u-name">' + esc(u.name) + (isSelf ? ' <span class="badge">当前</span>' : '') + '</td><td class="u-role">' + (u.role === 'admin' ? '<span class="badge green">管理员</span>' : '成员') + '</td><td class="num u-votes">' + u.votes + '</td><td class="u-date">' + new Date(u.createdAt).toLocaleDateString('zh-CN') + '</td>' +
      '<td class="u-ops"><button class="btn btn-sm" data-act="resetPwd" data-id="' + u.id + '">重置密码</button> ' +
      '<button class="btn btn-sm" data-act="toggleRole" data-id="' + u.id + '" data-v="' + (u.role === 'admin' ? 'member' : 'admin') + '">' + (u.role === 'admin' ? '设为成员' : '设为管理员') + '</button> ' +
      '<button class="btn btn-sm btn-danger" data-act="delUser" data-id="' + u.id + '"' + (isSelf ? ' disabled' : '') + '>删除</button></td></tr>';
  }).join('') : '<tr><td colspan="6" class="hint" style="text-align:center;padding:24px">无匹配账号</td></tr>';
}
function filteredAudit() {
  const cat = state.auditCat || 'all';
  const q = (state.auditQ || '').trim().toLowerCase();
  return (state.audit || []).filter(a => {
    if (cat !== 'all' && (a.category || 'config') !== cat) return false;
    if (!q) return true;
    const hay = [a.actor, a.actionLabel || a.action, a.targetLabel || a.target, a.categoryLabel || '', a.ip].join(' ').toLowerCase();
    return hay.includes(q);
  });
}
function renderAuditTable() {
  const tbody = $('#auditTableBody'), cnt = $('#auditFilterCount');
  if (!tbody) return;
  const list = filteredAudit();
  if (cnt) cnt.textContent = '显示 ' + list.length + ' / 共 ' + (state.audit || []).length + ' 条';
  const catBadge = c => ({ auth: 'badge', work: 'badge green', review: 'badge warn', vote: 'badge green', config: 'badge' }[c] || 'badge');
  tbody.innerHTML = list.length ? list.map(a =>
    '<tr><td class="au-time">' + new Date(a.at).toLocaleString('zh-CN') + '</td>' +
    '<td class="au-cat"><span class="' + catBadge(a.category) + '">' + esc(a.categoryLabel || '其他') + '</span></td>' +
    '<td class="t au-actor">' + esc(a.actor) + '</td>' +
    '<td class="au-act">' + esc(a.actionLabel || a.action) + '</td>' +
    '<td class="au-target">' + esc(a.targetLabel || a.target || '—') + '</td>' +
    '<td class="au-ip">' + esc(a.ip || '—') + '</td></tr>'
  ).join('') : '<tr><td colspan="6" class="hint" style="text-align:center;padding:24px">暂无符合条件的审计记录</td></tr>';
}
function exportAuditCsv() {
  const list = filteredAudit();
  if (!list.length) { toast('当前没有可导出的审计记录'); return; }
  const escCsv = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const rows = [['时间', '类型', '操作人', '操作', '对象', 'IP']];
  list.forEach(a => rows.push([new Date(a.at).toLocaleString('zh-CN'), a.categoryLabel || '其他', a.actor || '', a.actionLabel || a.action || '', a.targetLabel || a.target || '', a.ip || '']));
  const csv = '\uFEFF' + rows.map(r => r.map(escCsv).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'AI大赛-审计日志-' + new Date().toISOString().slice(0, 10) + '.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('已导出 ' + list.length + ' 条审计记录');
}
function adminRow(w, review) {
  const scope = review ? 'review' : 'works';
  const checked = state.sel[scope].has(w.id) ? ' checked' : '';
  const st = { approved: '<span class="badge green">已发布</span>', pending: '<span class="badge warn">待审核</span>', rejected: '<span class="badge red">已驳回</span>' }[w.status];
  let ops = review
    ? '<button class="btn btn-sm btn-primary" data-act="review" data-id="' + w.id + '" data-v="approved">通过发布</button><button class="btn btn-sm btn-danger" data-act="review" data-id="' + w.id + '" data-v="rejected">驳回</button>'
    : (w.status !== 'approved' ? '<button class="btn btn-sm btn-primary" data-act="review" data-id="' + w.id + '" data-v="approved">发布</button>' : '<button class="btn btn-sm" data-act="review" data-id="' + w.id + '" data-v="pending">下架</button>') +
      '<button class="btn btn-sm' + (w.finalist ? ' btn-primary' : '') + '" data-act="finalist" data-id="' + w.id + '" data-v="' + (w.finalist ? '0' : '1') + '">' + (w.finalist ? '取消晋级' : '标记晋级') + '</button>' +
      '<button class="btn btn-sm" data-act="edit" data-id="' + w.id + '">编辑</button><button class="btn btn-sm" data-act="open" data-id="' + w.id + '" data-from="#/admin">查看</button><button class="btn btn-sm btn-danger" data-act="del" data-id="' + w.id + '">删除</button>';
  return '<div class="admin-row has-chk"><input type="checkbox" class="admin-chk" data-chk="' + scope + '" data-id="' + w.id + '"' + checked + '><div class="code">' + esc(w.code) + '</div>' +
    '<div><h3>' + esc(w.title) + ' ' + st + (w.demo ? ' <span class="badge">演示</span>' : '') + (w.finalist ? ' <span class="badge green">晋级</span>' : '') + '</h3>' +
    '<div class="meta">' + esc(w.team || w.group) + ' · ' + esc(w.leader) + ' · ' + w.likes + ' 赞 · ' + new Date(w.createdAt).toLocaleDateString('zh-CN') + '</div></div>' +
    '<div class="ops">' + ops + '</div></div>';
}
function fieldDeptRow(n) {
  const ed = state.editField;
  const chk = '<td><input type="checkbox" class="admin-chk" data-chk="dept" data-id="' + esc(n) + '"' + (state.sel.dept.has(n) ? ' checked' : '') + '></td>';
  const inp = (id, val, ph) => '<input id="' + id + '" value="' + esc(val) + '" placeholder="' + (ph || '') + '" style="border:1px solid var(--field-border);border-radius:8px;padding:8px 10px;width:100%;max-width:220px">';
  if (ed && ed.type === 'dept' && ed.old === n) return '<tr>' + chk + '<td>' + inp('fieldEditInput', n) + '</td><td style="text-align:right;white-space:nowrap"><button class="btn btn-sm btn-primary" data-act="saveField" data-type="dept" data-old="' + esc(n) + '">保存</button> <button class="btn btn-sm" data-act="cancelEdit">取消</button></td></tr>';
  return '<tr>' + chk + '<td class="t">' + esc(n) + '</td><td style="text-align:right;white-space:nowrap"><button class="btn btn-sm" data-act="editField" data-type="dept" data-name="' + esc(n) + '">编辑</button> <button class="btn btn-sm btn-danger" data-act="delField" data-type="dept" data-name="' + esc(n) + '">删除</button></td></tr>';
}
function fieldPersonRow(p) {
  const ed = state.editField;
  const chk = '<td><input type="checkbox" class="admin-chk" data-chk="person" data-id="' + esc(p.name) + '"' + (state.sel.person.has(p.name) ? ' checked' : '') + '></td>';
  const inp = (id, val, ph) => '<input id="' + id + '" value="' + esc(val) + '" placeholder="' + (ph || '') + '" style="border:1px solid var(--field-border);border-radius:8px;padding:8px 10px;width:100%;max-width:220px">';
  if (ed && ed.type === 'person' && ed.old === p.name) return '<tr>' + chk + '<td>' + inp('fieldEditInput', p.name) + '</td><td>' + inp('fieldEditDept', p.dept || '', '部门') + '</td><td style="text-align:right;white-space:nowrap"><button class="btn btn-sm btn-primary" data-act="saveField" data-type="person" data-old="' + esc(p.name) + '">保存</button> <button class="btn btn-sm" data-act="cancelEdit">取消</button></td></tr>';
  return '<tr>' + chk + '<td class="t">' + esc(p.name) + '</td><td>' + esc(p.dept || '—') + '</td><td style="text-align:right;white-space:nowrap"><button class="btn btn-sm" data-act="editField" data-type="person" data-name="' + esc(p.name) + '">编辑</button> <button class="btn btn-sm btn-danger" data-act="delField" data-type="person" data-name="' + esc(p.name) + '">删除</button></td></tr>';
}
function fieldFiltered(type) {
  const F = state.fields || { depts: [], people: [] };
  const q = (state.fieldQ[type] || '').trim();
  return type === 'dept' ? F.depts.filter(n => !q || n.includes(q)) : F.people.filter(p => !q || p.name.includes(q) || (p.dept || '').includes(q));
}
function renderFieldTables() {
  [['dept', '#deptTableBody', '#deptPager', '#deptBatchBar', 3, fieldDeptRow], ['person', '#personTableBody', '#personPager', '#personBatchBar', 4, fieldPersonRow]].forEach(cfg => {
    const t = cfg[0], body = $(cfg[1]), pager = $(cfg[2]), bar = $(cfg[3]);
    if (!body) return;
    const list = fieldFiltered(t);
    const pages = Math.max(1, Math.ceil(list.length / 10));
    state.fieldPage[t] = Math.min(Math.max(1, state.fieldPage[t]), pages);
    const page = state.fieldPage[t];
    const slice = list.slice((page - 1) * 10, page * 10);
    const sel = state.sel[t];
    if (bar) {
      bar.innerHTML = '<span class="batch-cnt">已选 ' + sel.size + ' 项</span>' +
        '<button class="btn btn-sm" data-act="selFieldPage" data-type="' + t + '">全选当前页</button>' +
        '<button class="btn btn-sm" data-act="selNone" data-scope="' + t + '">清空</button>' +
        '<button class="btn btn-sm btn-danger" data-act="batchDelField" data-type="' + t + '"' + (sel.size ? '' : ' disabled') + '>批量删除已选</button>';
    }
    body.innerHTML = slice.length ? slice.map(cfg[5]).join('') : '<tr><td colspan="' + cfg[4] + '" class="hint">' + ((state.fieldQ[t] || '').trim() ? '无匹配字段' : '暂无字段') + '</td></tr>';
    if (pager) pager.innerHTML = (pages > 1 ? '<button class="btn btn-sm" data-act="fieldPage" data-type="' + t + '" data-v="-1"' + (page <= 1 ? ' disabled' : '') + '>上一页</button><span class="hint">第 ' + page + ' / ' + pages + ' 页</span><button class="btn btn-sm" data-act="fieldPage" data-type="' + t + '" data-v="1"' + (page >= pages ? ' disabled' : '') + '>下一页</button>' : '') + '<span class="hint" style="margin-left:auto">共 ' + list.length + ' 条</span>';
  });
}

async function loadMe() {
  try {
    const d = await api('/api/me');
    state.me = d.loggedIn ? d.user : null;
    state.mustChange = !!d.mustChange;
    state.votedToday = d.votedToday || [];
    state.remaining = d.loggedIn ? d.remaining : 3;
  } catch { state.me = null; }
  $('#userChip').textContent = state.me ? state.me.name + ' · 退出' : '登录 / 注册';
  const na = document.querySelector('[data-nav="#/admin"]');
  if (na) na.style.display = (state.me && state.me.role === 'admin') ? '' : 'none';
}
function rulesOn() { return !!state.settings.showRules; }
function canSubmitNow() { return rulesOn() && ((state.me && state.me.role === 'admin') || state.settings.canSubmit !== false); }
function noticeRules() {
  app.innerHTML = '<div class="panel" style="max-width:640px;margin:40px auto;text-align:center"><h2>规则奖项与申报入口尚未开放</h2><p class="hint">组委会开启后，此处将展示大赛规则、奖项设置与作品申报入口。敬请留意组委会通知。</p><a class="btn btn-primary" href="#/">返回作品广场</a></div>';
  afterRender();
}
function noticeSubmitClosed() {
  app.innerHTML = '<div class="panel" style="max-width:640px;margin:40px auto;text-align:center"><h2>作品申报已截止</h2><p class="hint">已提交作品可在「我的作品」查看。</p><a class="btn btn-primary" href="#/myworks">前往我的作品</a></div>';
  afterRender();
}
async function loadPublic() {
  const s = await api('/api/settings');
  state.settings = s;
  const nr = document.querySelector('[data-nav="#/rules"]');
  if (nr) nr.style.display = rulesOn() ? '' : 'none';
  const bn = (s.title || '') || 'AI 大赛作品评比';
  const bnFull = $('#brandName .bn-full');
  if (bnFull) bnFull.textContent = bn; else $('#brandName').textContent = bn;
  document.title = s.title || 'AI 大赛作品评比';
}
function setActiveNav(hash) {
  document.querySelectorAll('#nav .nav-link').forEach(b => {
    const t = b.dataset.nav;
    b.classList.toggle('active', t === '#/' ? (hash === '#/' || hash === '' || hash.startsWith('#/work/')) : hash.startsWith(t));
  });
  const nr = document.querySelector('[data-nav="#/rules"]');
  if (nr) nr.style.display = rulesOn() ? '' : 'none';
  const na = document.querySelector('[data-nav="#/admin"]');
  if (na) na.style.display = (state.me && state.me.role === 'admin') ? '' : 'none';
}
async function render() {
  const hash = location.hash || '#/';
  setActiveNav(hash);
  $('#nav').classList.remove('open');
  $('#navToggle').setAttribute('aria-expanded', 'false');
  document.querySelectorAll('.poster-modal').forEach(modal => modal.remove());
  try {
    await loadMe();
    if (state.me && state.mustChange && hash !== '#/change-password') { location.hash = '#/change-password'; return; }
    if (hash === '#/login') viewLogin();
    else if (hash === '#/change-password') viewChangePassword();
    else if (hash.startsWith('#/work/')) { await loadPublic(); viewDetail(await api('/api/works/' + hash.slice(7))); }
    else if (hash.startsWith('#/edit/')) { if (!state.me) return needLogin(); await loadPublic(); viewEdit(await api('/api/works/' + hash.slice(7))); }
    else if (hash === '#/rank') { location.hash = '#/'; return; }
    else if (hash === '#/finalists') { await loadPublic(); viewFinalists((await api('/api/finalists')).works); }
    else if (hash === '#/rules') { await loadPublic(); if (!rulesOn()) return noticeRules(); viewRules(); }
    else if (hash === '#/submit') { if (!state.me) return needLogin(); await loadPublic(); if (!rulesOn()) return noticeRules(); if (!canSubmitNow()) return noticeSubmitClosed(); viewSubmit(); }
    else if (hash === '#/myworks') { if (!state.me) return needLogin(); await loadPublic(); viewMyWorks((await api('/api/my/works')).works); }
    else if (hash === '#/myvotes') { if (!state.me) return needLogin(); viewMyVotes((await api('/api/my/votes')).votes); }
    else if (hash === '#/admin') {
      if (!state.me || state.me.role !== 'admin') app.innerHTML = '<div class="empty">管理后台需要管理员权限。请使用管理员账号登录。</div>';
      else {
        await loadPublic();
        const d = await api('/api/admin/works'); state.adminWorks = d.works; state.demoCount = d.demoCount;
        state.adminUsers = (await api('/api/admin/users')).users;
        state.audit = (await api('/api/admin/audit')).audit;
        state.custom = await api('/api/custom');
        state.fields = await api('/api/admin/fields');
        state.syncMode = (await api('/api/admin/sync-status')).mode;
        state.adminSettings = await api('/api/admin/settings');
        state.snapshots = (await api('/api/admin/snapshots')).snapshots || [];
        viewAdmin();
      }
    }
    else { await loadPublic(); state.limit = 12; await loadWorks(); viewHome(); }
  } catch (e) { app.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; }
  window.scrollTo(0, 0);
}
async function doLike(id) {
  try {
    const r = await api('/api/works/' + id + '/like', { method: 'POST', body: '{}' });
    state.remaining = r.remaining;
    toast(r.liked ? '点赞成功' : '已撤回当日点赞');
    await loadMe();
    const hash = location.hash || '#/';
    if (hash !== '#/') render();
    else { await loadPublic(); await loadWorks(); viewHome(); }
  } catch (e) { if (e.status === 401) needLogin(); else toast(e.message); }
}
$('#navToggle').addEventListener('click', () => {
  const open = $('#nav').classList.toggle('open');
  $('#navToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
});
document.addEventListener('click', async e => {
  const nav = e.target.closest('[data-nav]');
  if (nav) { location.hash = nav.dataset.nav; return; }
  if (e.target.closest('#userChip')) {
    if (state.me) { try { await api('/api/logout', { method: 'POST', body: '{}' }); } catch {} state.me = null; toast('已退出'); render(); }
    else location.hash = '#/login';
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, id = el.dataset.id, v = el.dataset.v;
  if (act === 'like') { state.me ? doLike(id) : needLogin(); }
  else if (act === 'unvote') doLike(id);
  else if (act === 'open') { sessionStorage.setItem('lh_detail_from', el.dataset.from || (location.hash === '#/myworks' ? '#/myworks' : (location.hash === '#/admin' ? '#/admin' : '#/'))); location.hash = '#/work/' + id; }
  else if (act === 'edit') { sessionStorage.setItem('lh_edit_from', el.dataset.from || ''); location.hash = '#/edit/' + id; }
  else if (act === 'back') location.hash = '#/';
  else if (act === 'backMine') location.hash = '#/myworks';
  else if (act === 'backAdmin') location.hash = '#/admin';
  else if (act === 'previewImg') openImgModal(el.dataset.src, el.dataset.title);
  else if (act === 'mediaMode') {
    const stage = $('#detailMediaStage'); if (!stage) return;
    stage.querySelectorAll('.ms-btn').forEach(b => b.classList.toggle('active', b.dataset.v === v));
    stage.querySelectorAll('.media-pane').forEach(p => {
      const show = p.dataset.pane === v;
      p.style.display = show ? '' : 'none';
      if (!show) { const vid = p.querySelector('video'); if (vid) try { vid.pause(); } catch {} }
    });
  }
  else if (act === 'selAll') {
    const sc = el.dataset.scope;
    if (sc === 'review') state.adminWorks.filter(w => w.status === 'pending').forEach(w => state.sel.review.add(w.id));
    else if (sc === 'works') state.adminWorks.forEach(w => state.sel.works.add(w.id));
    else if (sc === 'users') filteredUsers().filter(u => !state.me || u.id !== state.me.id).forEach(u => state.sel.users.add(u.id));
    if (sc === 'users') renderUsersTable(); else viewAdmin();
  }
  else if (act === 'selStatus') {
    state.sel.works.clear();
    state.adminWorks.filter(w => w.status === v).forEach(w => state.sel.works.add(w.id));
    viewAdmin();
  }
  else if (act === 'selNone') {
    const sc = el.dataset.scope;
    if (state.sel[sc]) state.sel[sc].clear();
    if (sc === 'dept' || sc === 'person') renderFieldTables();
    else if (sc === 'users') renderUsersTable();
    else viewAdmin();
  }
  else if (act === 'selFieldPage') {
    const t = el.dataset.type, list = fieldFiltered(t), page = state.fieldPage[t] || 1;
    list.slice((page - 1) * 10, page * 10).forEach(x => state.sel[t].add(t === 'dept' ? x : x.name));
    renderFieldTables();
  }
  else if (act === 'batchWorks') {
    const sc = el.dataset.scope, ids = [...state.sel[sc]];
    if (!ids.length) return;
    const labels = { approved: '通过发布', pending: '下架为待审核', rejected: '驳回', finalist_on: '标记晋级', finalist_off: '取消晋级', delete: '彻底删除（含点赞记录）' };
    if (v === 'delete') {
      openPwdConfirmModal({
        title: '批量删除作品',
        desc: '确认批量删除已选 <strong>' + ids.length + ' 条作品</strong>（含关联点赞记录）？<br>删除前系统将自动保存一份状态快照，可在「设置 → 状态快照与回滚」中恢复。',
        confirmText: '确认批量删除',
        onConfirm: async pwd => {
          const r = await api('/api/admin/works/batch', { method: 'POST', body: JSON.stringify({ ids, action: v, password: pwd }) });
          state.sel[sc].clear();
          const d = await api('/api/admin/works'); state.adminWorks = d.works; state.demoCount = d.demoCount;
          state.snapshots = (await api('/api/admin/snapshots')).snapshots || [];
          viewAdmin(); toast('批量删除完成：' + r.count + ' 条（已自动留存删前快照）');
        }
      });
      return;
    }
    if (!confirm('确认对已选 ' + ids.length + ' 条作品执行「' + (labels[v] || v) + '」？')) return;
    try {
      const r = await api('/api/admin/works/batch', { method: 'POST', body: JSON.stringify({ ids, action: v }) });
      state.sel[sc].clear();
      const d = await api('/api/admin/works'); state.adminWorks = d.works; state.demoCount = d.demoCount;
      viewAdmin(); toast('批量处理完成：' + r.count + ' 条');
    } catch (err) { toast(err.message); }
  }
  else if (act === 'batchUsers') {
    const ids = [...state.sel.users];
    if (!ids.length) return;
    const labels = { member: '设为成员', admin: '设为管理员', delete: '删除账号（其投票将作废）' };
    if (v === 'delete') {
      openPwdConfirmModal({
        title: '批量删除账号',
        desc: '确认批量删除已选 <strong>' + ids.length + ' 个账号</strong>（其投票将标记为无效）？<br>删除前系统将自动保存一份状态快照以支持回滚。',
        confirmText: '确认批量删除',
        onConfirm: async pwd => {
          const r = await api('/api/admin/users/batch', { method: 'POST', body: JSON.stringify({ ids, action: v, password: pwd }) });
          state.sel.users.clear();
          state.adminUsers = (await api('/api/admin/users')).users;
          state.snapshots = (await api('/api/admin/snapshots')).snapshots || [];
          viewAdmin(); toast('批量删除完成：' + r.count + ' 个账号（已自动留存删前快照）');
        }
      });
      return;
    }
    if (!confirm('确认对已选 ' + ids.length + ' 个账号执行「' + (labels[v] || v) + '」？')) return;
    try {
      const r = await api('/api/admin/users/batch', { method: 'POST', body: JSON.stringify({ ids, action: v }) });
      state.sel.users.clear();
      state.adminUsers = (await api('/api/admin/users')).users;
      viewAdmin(); toast('批量处理完成：' + r.count + ' 个账号');
    } catch (err) { toast(err.message); }
  }
  else if (act === 'batchDelField') {
    const t = el.dataset.type, names = [...state.sel[t]];
    if (!names.length) return;
    if (!confirm('确认批量删除已选 ' + names.length + ' 条' + (t === 'dept' ? '部门' : '人员') + '字段？')) return;
    try {
      const r = await api('/api/admin/fields/batch', { method: 'POST', body: JSON.stringify({ type: t, action: 'delete', names }) });
      state.sel[t].clear();
      state.fields = await api('/api/admin/fields');
      viewAdmin(); toast('已批量删除 ' + r.count + ' 条字段');
    } catch (err) { toast(err.message); }
  }
  else if (act === 'batchAddField') {
    const t = el.dataset.type;
    const ta = $(t === 'dept' ? '#batchDeptInput' : '#batchPersonInput');
    const names = ((ta && ta.value) || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!names.length) { toast('请先输入至少一行名称'); return; }
    try {
      const r = await api('/api/admin/fields/batch', { method: 'POST', body: JSON.stringify({ type: t, action: 'add', names }) });
      if (ta) ta.value = '';
      state.fields = await api('/api/admin/fields');
      viewAdmin(); toast('已批量新增 ' + r.count + ' 条字段');
    } catch (err) { toast(err.message); }
  }
  else if (act === 'page') { state.page = Math.max(1, Number(v)); await loadWorks(); viewHome(); }
  else if (act === 'sort') { state.sort = v; state.page = 1; await loadWorks(); viewHome(); }
  else if (act === 'refresh') { await loadWorks(); viewHome(); toast('票数已刷新'); }
  else if (act === 'authTab') { state.authTab = v; viewLogin(); }
  else if (act === 'share') {
    const url = location.origin + location.pathname + '#/work/' + id;
    try { await navigator.clipboard.writeText('帮忙投一票：AI 大赛作品评比，每人每天 3 票。链接：' + url); toast('拉票链接已复制'); } catch { toast(url); }
  }
  else if (act === 'poster') { try { makePoster(await api('/api/works/' + id)); } catch (e) { toast(e.message); } }
  else if (act === 'atab') { state.adminTab = v; if (v === 'audit') { try { state.audit = (await api('/api/admin/audit')).audit; } catch {} } else if (v === 'settings') { try { state.snapshots = (await api('/api/admin/snapshots')).snapshots || []; } catch {} } viewAdmin(); }
  else if (act === 'delCustom') { try { await api('/api/admin/custom', { method: 'DELETE', body: JSON.stringify({ type: el.dataset.type, name: el.dataset.name }) }); state.custom = await api('/api/custom'); viewAdmin(); toast('已删除'); } catch (err) { toast(err.message); } }
  else if (act === 'editField') {
    state.editField = { type: el.dataset.type, old: el.dataset.name };
    const list = fieldFiltered(el.dataset.type);
    const idx = list.findIndex(x => (el.dataset.type === 'dept' ? x : x.name) === el.dataset.name);
    if (idx > -1) state.fieldPage[el.dataset.type] = Math.floor(idx / 10) + 1;
    viewAdmin();
  }
  else if (act === 'fieldPage') { state.fieldPage[el.dataset.type] += parseInt(el.dataset.v, 10); renderFieldTables(); }
  else if (act === 'adminSort') { state.adminSort = v; viewAdmin(); }
  else if (act === 'cancelEdit') { state.editField = null; viewAdmin(); }
  else if (act === 'saveField') {
    const name = ($('#fieldEditInput') || {}).value || '';
    const dept = ($('#fieldEditDept') || {}).value || '';
    try {
      await api('/api/admin/fields', { method: 'PATCH', body: JSON.stringify({ type: el.dataset.type, old: el.dataset.old, name: name.trim(), dept: dept.trim() }) });
      state.fields = await api('/api/admin/fields'); state.editField = null; viewAdmin(); toast('字段已更新');
    } catch (err) { toast(err.message); }
  }
  else if (act === 'delField') {
    if (!confirm('删除字段「' + el.dataset.name + '」？仅影响后续选项/联想，已提交作品保留原值。')) return;
    try { await api('/api/admin/fields', { method: 'DELETE', body: JSON.stringify({ type: el.dataset.type, name: el.dataset.name }) }); state.fields = await api('/api/admin/fields'); viewAdmin(); toast('字段已删除'); } catch (err) { toast(err.message); }
  }
  else if (act === 'scrollfin') { const el = document.querySelector('#finlist'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }
  else if (act === 'finalist') {
    try {
      await api('/api/admin/works/' + id + '/finalist', { method: 'POST', body: JSON.stringify({ finalist: v === '1' }) });
      const d = await api('/api/admin/works'); state.adminWorks = d.works; viewAdmin();
      toast(v === '1' ? '已标记晋级，晋级名单页同步展示' : '已取消晋级');
    } catch (err) { toast(err.message); }
  }
  else if (act === 'refreshAdmin') { const d = await api('/api/admin/works'); state.adminWorks = d.works; state.demoCount = d.demoCount; state.adminUsers = (await api('/api/admin/users')).users; state.audit = (await api('/api/admin/audit')).audit; state.custom = await api('/api/custom'); state.fields = await api('/api/admin/fields'); state.adminSettings = await api('/api/admin/settings'); state.snapshots = (await api('/api/admin/snapshots')).snapshots || []; viewAdmin(); toast('已刷新'); }
  else if (act === 'refreshSnapshots') { try { state.snapshots = (await api('/api/admin/snapshots')).snapshots || []; viewAdmin(); toast('快照列表已刷新'); } catch (err) { toast(err.message); } }
  else if (act === 'rollbackSnap') {
    openPwdConfirmModal({
      title: '回滚到历史状态',
      desc: '确认回滚至 <strong>' + esc(el.dataset.time || '') + '</strong>（' + esc(el.dataset.reason || '') + '）？<br>回滚后数据将恢复为：<strong>' + esc(el.dataset.meta || '') + '</strong>。<br>提示：回滚前系统会自动备份当前状态，且审计日志不会丢失。',
      confirmText: '确认回滚',
      onConfirm: async pwd => {
        await api('/api/admin/snapshots/' + id + '/rollback', { method: 'POST', body: JSON.stringify({ password: pwd }) });
        const d = await api('/api/admin/works'); state.adminWorks = d.works; state.demoCount = d.demoCount;
        state.adminUsers = (await api('/api/admin/users')).users;
        state.audit = (await api('/api/admin/audit')).audit;
        state.adminSettings = await api('/api/admin/settings');
        state.snapshots = (await api('/api/admin/snapshots')).snapshots || [];
        await loadPublic();
        viewAdmin();
        toast('已成功回滚到所选历史状态');
      }
    });
  }
  else if (act === 'review') { try { await api('/api/admin/works/' + id + '/status', { method: 'POST', body: JSON.stringify({ status: v }) }); const d = await api('/api/admin/works'); state.adminWorks = d.works; viewAdmin(); toast(v === 'approved' ? '已发布' : v === 'rejected' ? '已驳回' : '已下架'); } catch (err) { toast(err.message); } }
  else if (act === 'del') {
    const w0 = (state.adminWorks || []).find(x => x.id === id);
    const label = w0 ? (w0.code + ' · ' + w0.title) : id;
    openPwdConfirmModal({
      title: '删除作品',
      desc: '确认删除作品 <strong>' + esc(label) + '</strong>（含其点赞记录）？<br>删除前系统将自动留存状态快照，可在「设置 → 状态快照与回滚」中恢复。',
      confirmText: '确认删除',
      onConfirm: async pwd => {
        await api('/api/admin/works/' + id, { method: 'DELETE', body: JSON.stringify({ password: pwd }) });
        const d = await api('/api/admin/works'); state.adminWorks = d.works; state.demoCount = d.demoCount;
        state.snapshots = (await api('/api/admin/snapshots')).snapshots || [];
        viewAdmin(); toast('作品已删除（已自动留存删前快照）');
      }
    });
  }
  else if (act === 'resetPwd') {
    const p = prompt('输入新密码（≥8位含两类字符）');
    if (!p) return;
    try { await api('/api/admin/users/' + id, { method: 'PATCH', body: JSON.stringify({ password: p }) }); toast('密码已重置，该账号全部下线'); } catch (err) { toast(err.message); }
  }
  else if (act === 'toggleRole') { try { await api('/api/admin/users/' + id, { method: 'PATCH', body: JSON.stringify({ role: v }) }); state.adminUsers = (await api('/api/admin/users')).users; viewAdmin(); toast('角色已更新'); } catch (err) { toast(err.message); } }
  else if (act === 'delUser') {
    const u0 = (state.adminUsers || []).find(x => x.id === id);
    openPwdConfirmModal({
      title: '删除账号',
      desc: '确认删除账号 <strong>' + esc(u0 ? u0.name : id) + '</strong>？其投票将标记为无效票。<br>删除前系统将自动留存状态快照以支持回滚。',
      confirmText: '确认删除账号',
      onConfirm: async pwd => {
        await api('/api/admin/users/' + id, { method: 'DELETE', body: JSON.stringify({ password: pwd }) });
        state.adminUsers = (await api('/api/admin/users')).users;
        state.snapshots = (await api('/api/admin/snapshots')).snapshots || [];
        viewAdmin(); toast('账号已删除（已自动留存删前快照）');
      }
    });
  }
  else if (act === 'saveSettings') { try { await api('/api/admin/settings', { method: 'POST', body: JSON.stringify({ title: $('#setTitle').value, votingOpen: $('#setOpen').checked, showRules: $('#setRules').checked }) }); state.adminSettings = await api('/api/admin/settings'); state.snapshots = (await api('/api/admin/snapshots')).snapshots || []; await loadPublic(); viewAdmin(); toast('设置已保存'); } catch (err) { toast(err.message); } }
  else if (act === 'clearDemo') {
    openPwdConfirmModal({
      title: '一键清空演示数据',
      desc: '确认清空全部 <strong>' + state.demoCount + ' 条演示作品</strong>及其点赞记录？<br>清空前系统将自动留存状态快照以支持回滚。',
      confirmText: '确认清空',
      onConfirm: async pwd => {
        const r = await api('/api/admin/clear-demo', { method: 'POST', body: JSON.stringify({ password: pwd }) });
        const d = await api('/api/admin/works'); state.adminWorks = d.works; state.demoCount = d.demoCount;
        state.snapshots = (await api('/api/admin/snapshots')).snapshots || [];
        viewAdmin(); toast('已清空 ' + r.removed + ' 条演示数据（已自动留存删前快照）');
      }
    });
  }
  else if (act === 'export') {
    try { const d = await api('/api/admin/export'); const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ai-contest-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); URL.revokeObjectURL(a.href); toast('备份已导出'); } catch (err) { toast(err.message); }
  }
  else if (act === 'mwTab') { state.myWorksTab = v; viewMyWorks(); }
  else if (act === 'selfDel') { openSelfDeleteModal(id, el.dataset.code || '', el.dataset.title || '', el.dataset.likes || 0); }
  else if (act === 'auditCat') { state.auditCat = v; viewAdmin(); }
  else if (act === 'exportAuditCsv') { exportAuditCsv(); }
  else if (act === 'logoutAll') { openLogoutModal(); }
  else if (act === 'syncNow') { try { const r = await api('/api/admin/sync', { method: 'POST', body: '{}' }); toast('沉淀完成：作品 ' + r.works + ' / 投票 ' + r.votes + '（通道 ' + r.mode + '）'); } catch (err) { toast(err.message); } }
});
document.addEventListener('change', e => {
  const chk = e.target.closest('input[data-chk]');
  if (!chk) return;
  const sc = chk.dataset.chk, id = chk.dataset.id;
  if (!state.sel[sc]) return;
  if (chk.checked) state.sel[sc].add(id); else state.sel[sc].delete(id);
  if (sc === 'dept' || sc === 'person') renderFieldTables();
  else if (sc === 'users') renderUsersTable();
  else viewAdmin();
});
restoreDemoFiles().catch(() => {}).then(() => {
  window.addEventListener('hashchange', render);
  render();
});