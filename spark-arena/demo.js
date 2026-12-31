'use strict';

const demoKey = 'spark-arena-5007-demo-v1';
const demoGroups = seedWorks.map((work, index) => ({
  g: '第' + (index + 1) + '组',
  dept: work.dept,
  rep: work.author
}));
const demoSeed = seedWorks.map((work, index) => ({
  id: work.id, code: work.id, title: work.title, team: work.dept,
  group: demoGroups[index].g, dept: work.dept, leader: work.author,
  summary: work.summary, desc: work.summary, value: work.impact, aiTools: work.stack,
  baseLikes: work.votes, order: work.createdAt, demo: true, finalist: index < 3,
  status: 'approved'
}));

let mediaDatabase;
const mediaUrls = new Map();
function mediaStore() {
  mediaDatabase ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(demoKey, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return mediaDatabase;
}
async function saveDemoFile(blob) {
  const id = crypto.randomUUID();
  const db = await mediaStore();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction('files', 'readwrite');
    transaction.objectStore('files').put(blob, id);
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
  });
  const url = URL.createObjectURL(blob);
  mediaUrls.set(id, url);
  return {id, url};
}
async function restoreDemoFiles() {
  const db = await mediaStore();
  await new Promise((resolve, reject) => {
    const request = db.transaction('files').objectStore('files').openCursor();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return resolve();
      mediaUrls.set(cursor.key, URL.createObjectURL(cursor.value));
      cursor.continue();
    };
  });
}
function demoMediaId(url) {
  for (const [id, objectUrl] of mediaUrls) {
    if (objectUrl === url) return id;
  }
  return '';
}
async function demoMedia(_path, {body}) {
  const {url} = await saveDemoFile(body);
  return Response.json({url});
}

function demoError(message, status = 400) {
  throw Object.assign(new Error(message), {status});
}
async function demoApi(path, options = {}) {
  const {pathname, searchParams} = new URL(path, location.origin);
  const method = options.method || 'GET';
  const body = JSON.parse(options.body || '{}');
  const db = JSON.parse(localStorage.getItem(demoKey) || 'null') ||
    {names: [], works: [], votes: [], attachments: {}, sequence: 6};
  const save = () => localStorage.setItem(demoKey, JSON.stringify(db));
  const name = sessionStorage.getItem(demoKey);
  const day = new Date().toLocaleDateString('sv-SE');
  const ownVotes = db.votes.filter(vote => vote.name === name && vote.day === day);
  const user = name ? {name, role: 'participant'} : null;
  const all = [...demoSeed, ...db.works];
  const present = work => {
    const isOwner = !!name && work.owner === name;
    return {
      ...work, isOwner, canEdit: isOwner, canDelete: isOwner,
      cover: mediaUrls.get(work.cover) || '',
      video: mediaUrls.get(work.video) || '',
      atts: (work.attachments || []).map(id => ({...db.attachments[id], id, url: mediaUrls.get(id) || ''})),
      likes: (work.baseLikes || 0) + db.votes.filter(vote => vote.id === work.id).length,
      liked: ownVotes.some(vote => vote.id === work.id)
    };
  };
  const publicWorks = () => all.filter(work => work.status === 'approved').map(present)
    .sort((a, b) => b.likes - a.likes || a.order - b.order)
    .map((work, index, list) => ({
      ...work, rank: list.findIndex(other => other.likes === work.likes) + 1,
      tied: list.some(other => other.id !== work.id && other.likes === work.likes)
    }));
  const signedIn = () => { if (!name) demoError('请先登录演示账号', 401); };

  switch (pathname) {
    case '/api/settings':
      return {title: 'AI 大赛作品评比', votingOpen: true, showRules: true,
        canSubmit: true, canSelfDelete: true, canEditWork: true, groups: demoGroups};
    case '/api/me':
      return {loggedIn: !!user, user, remaining: 3 - ownVotes.length, votedToday: ownVotes.map(vote => vote.id)};
    case '/api/register':
    case '/api/login': {
      const nickname = String(body.name || '').trim();
      if (!nickname || nickname.length > 20) demoError('请输入 1 至 20 字的演示昵称');
      if (pathname === '/api/register') {
        if (db.names.includes(nickname)) demoError('此昵称已注册，请直接登录');
        db.names.push(nickname);
        save();
      } else if (!db.names.includes(nickname)) {
        demoError('此演示昵称尚未注册');
      }
      sessionStorage.setItem(demoKey, nickname);
      return {user: {name: nickname, role: 'participant'}};
    }
    case '/api/logout':
      sessionStorage.removeItem(demoKey);
      return {};
    case '/api/depts':
      return {depts: demoGroups.map(group => group.dept),
        byGroup: Object.fromEntries(demoGroups.map(group => [group.g, [group.dept]]))};
    case '/api/people':
      return {people: demoGroups.filter(group => group.rep.includes(searchParams.get('q') || ''))
        .map(group => ({name: group.rep, group: group.g, dept: group.dept}))};
    case '/api/custom':
      return {};
    case '/api/finalists':
      return {works: publicWorks().filter(work => work.finalist)};
    case '/api/my/works':
      signedIn();
      return {works: db.works.filter(work => work.owner === name).map(present).reverse()};
    case '/api/my/votes':
      signedIn();
      return {votes: db.votes.filter(vote => vote.name === name)
        .map(vote => ({workId: vote.id, today: vote.day === day, title: all.find(work => work.id === vote.id)?.title || '已删除作品'}))};
    case '/api/attach': {
      signedIn();
      const bytes = Uint8Array.from(atob(body.data), byte => byte.charCodeAt(0));
      const extension = body.name.split('.').pop().toLowerCase();
      const imageTypes = {png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp'};
      const blob = new Blob([bytes], {type: imageTypes[extension] || 'application/octet-stream'});
      const {id} = await saveDemoFile(blob);
      db.attachments[id] = {name: body.name, size: blob.size};
      save();
      return {id, ...db.attachments[id]};
    }
  }

  const workFields = () => ({
    title: body.title, team: body.team, company: body.company, group: body.group, dept: body.dept,
    leader: body.leader, members: String(body.members || '').split(',').filter(Boolean),
    divisions: body.divisions, summary: body.summary, desc: body.desc, value: body.value,
    attType: body.attType, cover: demoMediaId(body.cover), video: demoMediaId(body.video),
    attachments: body.attachments || []
  });
  if (pathname === '/api/works') {
    if (method === 'POST') {
      signedIn();
      const order = ++db.sequence;
      const code = 'SA-' + String(order).padStart(3, '0');
      db.works.push({...workFields(), id: code, code, owner: name, order, demo: true, status: 'pending'});
      save();
      return {code};
    }
    const page = Number(searchParams.get('page')) || 1;
    const limit = Number(searchParams.get('limit')) || 12;
    const works = publicWorks();
    if (searchParams.get('sort') === 'new') works.sort((a, b) => b.order - a.order);
    return {works: works.slice((page - 1) * limit, page * limit), total: works.length};
  }

  const match = pathname.match(/^\/api\/works\/([\w-]+)(?:\/(like|delete))?$/);
  if (!match) demoError('此功能需要赛事服务', 404);
  const work = all.find(item => item.id === match[1]);
  if (!work || (work.status !== 'approved' && (!name || work.owner !== name))) {
    demoError('找不到作品', 404);
  }
  if (match[2] === 'like') {
    signedIn();
    const previous = ownVotes.find(vote => vote.id === work.id);
    if (previous) {
      db.votes = db.votes.filter(vote => vote !== previous);
    } else {
      if (work.status !== 'approved') demoError('作品待审核');
      if (ownVotes.length >= 3) demoError('今日票数已用完');
      db.votes.push({id: work.id, name, day});
    }
    save();
    return {liked: !previous, remaining: 3 - ownVotes.length + (previous ? 1 : -1)};
  }
  if (method === 'PUT' || match[2] === 'delete') {
    signedIn();
    if (work.owner !== name) demoError('只能操作自己的作品', 403);
    if (match[2] === 'delete') {
      db.works = db.works.filter(item => item.id !== work.id);
      db.votes = db.votes.filter(vote => vote.id !== work.id);
    } else {
      Object.assign(work, workFields());
    }
    save();
    return {};
  }
  return work.status === 'approved' ? publicWorks().find(item => item.id === work.id) : present(work);
}
