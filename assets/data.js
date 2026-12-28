// 唯一数据源。客户名脱敏；数字均取自原始履历。
window.SITE = {
  name: "Sydd",
  gender: "女",
  role: "FDE · CSM",
  org: "点圈科技（钉钉生态）",
  status: "在职，考虑机会",
  now: "某跨国印刷包装集团 · 千问办公陪跑落地",
  email: "weijing_si@163.com",
  github: "https://github.com/SIDADA0",
  githubHandle: "SIDADA0",
  stats: [
    { n: "6", u: "年", t: "企服客户成功 · 2 年 AI 实操" },
    { n: "20+", u: "项", t: "主项目已交付业务场景" },
    { n: "-70%", u: "", t: "AI 辅助单客户交付周期" },
  ],
};

window.CLUSTERS = [
  { id: "lead", label: "当前主项目", en: "01 / NOW" },
  { id: "past", label: "代表案例", en: "02 / CASES" },
  { id: "tool", label: "工具与看板", en: "03 / TOOLS" },
  { id: "event", label: "峰会与培训", en: "04 / EVENTS" },
  { id: "repo", label: "GitHub 收藏", en: "05 / GITHUB" },
];

window.PROJECTS = [
  // 01 当前主项目（客户名称已脱敏）
  {
    id: "ai-office", c: "lead", featured: true, year: "2026.09–至今",
    name: "千问办公 AI 提效陪跑", client: "某跨国印刷包装集团",
    line: "7 组 65 人并行陪跑。线下 Excel 与纸质审批迁入 AI 表格与数字员工，跨部门汇总提速 60%+。",
    metric: "20+", metricT: "项业务场景已交付",
    tags: ["FDE 负责人", "7 组 65 人", "汇总效率 +60%"]
  },
  {
    id: "ai-table", c: "lead", year: "2026",
    name: "7 类生产管理场景快速上线", client: "某跨国印刷包装集团",
    line: "覆盖设备台账、日工时、人均产值、品质异常、刀模寿命等生产管理台账。",
    metric: "≤1 周", metricT: "需求确认到上线",
    tags: ["千问办公 AI 表格", "生产台账"]
  },
  {
    id: "approval", c: "lead", year: "2026",
    name: "数字员工触达与审批流自动化", client: "某跨国印刷包装集团",
    line: "设备保养提醒覆盖 10+ 台生产设备并自动回填；24 条审批流申请—审批—归档全链路可查。",
    metric: "-60%+", metricT: "审批流转周期",
    tags: ["数字员工", "24 条审批流"]
  },
  {
    id: "governance", c: "lead", year: "2026",
    name: "部门知识库与席位积分治理", client: "某跨国印刷包装集团",
    line: "按部门沉淀业务知识库，每周五自动产出全员周报；配套席位积分看板量化使用深度。",
    metric: "每周五", metricT: "全员周报自动生成",
    tags: ["知识库", "AI 治理", "积分看板"]
  },
  {
    id: "contest", c: "lead", year: "2026",
    name: "企业 AI 大赛作品评比系统", client: "某跨国印刷包装集团",
    line: "承接企业内部 AI 赛事的作品提交、评委打分与实时排行，Node 零依赖单文件全栈架构。",
    metric: "全栈", metricT: "独立交付上线",
    tags: ["Node.js", "vibecoding", "原子存储"]
  },
  {
    id: "customs", c: "lead", year: "2026",
    name: "报关资料协作与台账系统", client: "某跨国印刷包装集团",
    line: "市场、财务关务、管理员三角色工作台，迁入 110+ 老料号并完成 14 项安全加固。",
    metric: "110+", metricT: "老料号全量在册",
    tags: ["Node + SQLite", "三角色看板"]
  },

  // 02 代表案例（过往客户脱敏）
  {
    id: "aily", c: "past", featured: true, year: "2025–2026",
    name: "多品牌内容创作 AI 提效", client: "某多品牌内容营销企业 · 飞书 Aily",
    line: "定制行业提示词与脚本模板库，季度内落地内容、运营、直播三部门，延伸至数据复盘。",
    metric: "+200%", metricT: "业务价值转化 · 单条工时 -1/3",
    tags: ["飞书 Aily", "项目负责人", "多维表格"]
  },
  {
    id: "logistics", c: "past", featured: true, year: "2022–2025",
    name: "运单系统表格组件化提效", client: "某物流 TOP3 标杆企业 · MasterGo",
    line: "3 周完成迁移管控，2 个月落地组件库与插槽状态切换，从设计部扩展至产研团队采购。",
    metric: "3→0.5", metricT: "人日/复杂表格 · 增购 +300%",
    tags: ["KA 负责人", "官网年度案例"]
  },
  {
    id: "energy", c: "past", year: "2026",
    name: "手工 Excel 到 AI 原生经营方案", client: "某能源企业",
    line: "拆解数据清洗、流程标准化、Agent 介入三阶段实施路径与里程碑。",
    metric: "3 阶段", metricT: "分步落地方案",
    tags: ["售前方案", "经营看板"]
  },

  // 03 工具与看板（个人交付与售前工具）
  {
    id: "spark-arena", c: "tool", featured: true, year: "2026",
    name: "Spark Arena · 可复刻企业 AI 大赛平台",
    line: "面向企业全员 AI 赛事的商业级复刻架构：多赛事路由、四角色 RBAC、三档访问闸门、高危二次确认与 50 份快照回滚。",
    metric: "10 min", metricT: "开赛向导 · 商业全栈复刻",
    tags: ["GitHub Pages", "Next.js + Prisma", "商业大赛平台"],
    url: "https://sidada0.github.io/spark-arena/"
  },
  {
    id: "qwenwork-workshop-deck", c: "tool", featured: true, year: "2026",
    name: "千问办公 · 企业 AI 工作坊宣讲",
    line: "16:9 交互式网页宣讲：底层架构图谱、安全治理四象限、8 条零前提提示词工作台、信通院 5 证核验与标杆案例卡，支持在线改字与 PDF 导出。",
    metric: "16 页", metricT: "8 条零前提提示词 · 现场即演",
    tags: ["GitHub Pages", "交互式 PPT", "工作坊宣讲"],
    url: "https://sidada0.github.io/qwenwork-workshop-deck/"
  },
  {
    id: "apparel-ai-solution", c: "tool", featured: true, year: "2026",
    name: "服装外贸制造 · AI 落地售前解决方案",
    line: "面向服装外贸制造企业的交互式售前方案：3D 针织水波/火星双特效揭幕、4 类通用角色弹性配比、全流程 AI 场景、8 类典型外贸单据脱敏识图演示与 12 周 FDE 陪跑计划。",
    metric: "8 类", metricT: "典型单据识图 · 12 周 FDE 陪跑",
    tags: ["GitHub Pages", "售前解决方案", "服装制造 AI"],
    url: "https://sidada0.github.io/apparel-ai-solution/"
  },
  {
    id: "ai-vertical-index", c: "tool", featured: true, year: "2026",
    name: "VERTICORE · 垂直领域 AI 模型与工作流索引",
    line: "2026 垂直领域 AI 模型格局、选型决策器、6 条端到端生产管线与 3×8 沉浸式跑通向导。",
    metric: "39 模型", metricT: "7 大赛道 · 6 条生产管线",
    tags: ["GitHub Pages", "AI 选型", "Workflows"],
    url: "https://sidada0.github.io/ai-vertical-index/#workflows"
  },
  {
    id: "d-design-studio", c: "tool", featured: true, year: "2026",
    name: "D-Design Studio · 风格规范画廊",
    line: "统一设计规范库、可视化风格画廊与多 Agent 自动同步/打包引擎。",
    metric: "画廊", metricT: "统一设计规范与多端同步",
    tags: ["GitHub Pages", "Design System", "风格画廊"],
    url: "https://sidada0.github.io/d-design-studio/"
  },
  {
    id: "fde-bench", c: "tool", year: "2026",
    name: "FDE 工作台与场景 ROI 量化器",
    line: "将业务场景的频次、耗时与人力折算为可复核的工时与金额收益，支持汇报视图与一页纸导出。",
    metric: "7→4 天", metricT: "标准化 Prompt 压缩响应周期",
    tags: ["GitHub Pages", "ROI 测算", "FDE 工具"],
    url: "https://sidada0.github.io/fde-roi/"
  },
  {
    id: "demo-lib", c: "tool", year: "2026",
    name: "AI 场景实操演示中心",
    line: "按岗位归纳的高频办公 AI 实操演示页，售前拜访即开即演。",
    metric: "47 页", metricT: "活跃静态交付页沉淀",
    tags: ["演示库", "售前资产"],
    url: "https://tyc3528s.qwenwork.host/"
  },
  {
    id: "pricing", c: "tool", year: "2026",
    name: "商业版本报价与运维选配器",
    line: "输入席位规模与模块组合，实时测算版本报价与服务包配置。",
    metric: "秒级", metricT: "现场生成报价单",
    tags: ["报价测算", "选配单"]
  },
  {
    id: "memory", c: "tool", year: "2026",
    name: "跨 Agent 三层记忆治理库",
    line: "基于 Obsidian + Git + 钉钉 AI 表格，让多端 AI 工具共享同一份项目上下文与 SOP。",
    metric: "L0–L2", metricT: "三层上下文零漂移",
    tags: ["Agent 治理", "SSOT"]
  },

  // 04 峰会与培训
  {
    id: "summit", c: "event", year: "2026",
    name: "行业峰会讲解与场景转化",
    line: "单场触达 50+ 家企业客户，输出针对性业务落地方案并跟进签约。",
    metric: "50+ 家", metricT: "单场触达 · 转化 2 家签约",
    tags: ["峰会讲解", "方案转化"]
  },
  {
    id: "camp", c: "event", year: "2026",
    name: "伙伴 AI Camp 与先锋带练",
    line: "设计场景 PK 擂台、必修课领取与新员工分级实操培训体系。",
    metric: "SOP", metricT: "新人培养与模板考核",
    tags: ["实操带练", "考核体系"]
  }
];

// 已发布在线项目（全部托管于 GitHub Pages，支持站内点击卡片直接实时预览）
window.PUBLISHED_SITES = [
  {
    id: "pub-ai-vertical-index",
    code: "01 / WORKFLOWS",
    name: "VERTICORE · 垂直领域 AI 模型与工作流索引",
    shortName: "AI 模型与工作流索引",
    badge: "GitHub Pages",
    metric: "39 模型 · 6 管线",
    line: "7 大垂类赛道选型库、6 条端到端 AI 生产管线与 3×8 沉浸式全流程跑通向导。",
    url: "https://sidada0.github.io/ai-vertical-index/#workflows",
    displayUrl: "sidada0.github.io/ai-vertical-index/#workflows"
  },
  {
    id: "pub-d-design-studio",
    code: "02 / DESIGN SYSTEM",
    name: "D-Design Studio · 风格规范画廊",
    shortName: "D-Design Studio",
    badge: "GitHub Pages",
    metric: "设计规范库",
    line: "统一设计规范库、可视化风格画廊与多 Agent 自动同步/打包引擎。",
    url: "https://sidada0.github.io/d-design-studio/",
    displayUrl: "sidada0.github.io/d-design-studio/"
  },
  {
    id: "pub-fde-roi",
    code: "03 / FDE TOOL",
    name: "FDE 工作台与场景 ROI 量化器",
    shortName: "FDE ROI 量化器",
    badge: "GitHub Pages",
    metric: "ROI 测算 · 汇报导出",
    line: "将业务场景的频次、耗时与人力折算为可复核的工时与金额收益，支持汇报视图与 PDF 导出。",
    url: "https://sidada0.github.io/fde-roi/",
    displayUrl: "sidada0.github.io/fde-roi/"
  },
  {
    id: "pub-spark-arena",
    code: "04 / AI CONTEST",
    name: "Spark Arena · 可复刻企业 AI 大赛平台",
    shortName: "Spark Arena AI 大赛",
    badge: "GitHub Pages",
    metric: "多赛事 · 安全复刻",
    line: "暖纸生态绿交互演示版：作品广场、三甲领奖台、投票与评审、Canvas 分享海报与全链路安全底座。",
    url: "https://sidada0.github.io/spark-arena/",
    displayUrl: "sidada0.github.io/spark-arena/"
  },
  {
    id: "pub-apparel-ai-solution",
    code: "05 / PRESALES",
    name: "服装外贸制造 · AI 落地售前解决方案",
    shortName: "服装制造 AI 方案",
    badge: "GitHub Pages",
    metric: "8 类单据 · FDE 陪跑",
    line: "双模式交互式售前方案：3D 针织水波/火星双特效揭幕、4 类通用角色弹性配比、成衣全流程场景与 8 类脱敏单据识图演示。",
    url: "https://sidada0.github.io/apparel-ai-solution/",
    displayUrl: "sidada0.github.io/apparel-ai-solution/"
  },
  {
    id: "pub-qwenwork-workshop",
    code: "06 / WORKSHOP",
    name: "千问办公 · 企业 AI 工作坊宣讲",
    shortName: "千问办公工作坊",
    badge: "GitHub Pages",
    metric: "16 页交互 · 8 条提示词",
    line: "16:9 交互式网页宣讲：底层架构图谱、安全治理四象限、8 条零前提提示词工作台、信通院 5 证核验与标杆撕拉案例卡。",
    url: "https://sidada0.github.io/qwenwork-workshop-deck/",
    displayUrl: "sidada0.github.io/qwenwork-workshop-deck/"
  }
];

// 05 GitHub 精选仓库（标注为 Fork 收藏 / 日常学习与工具链）
window.REPOS = [
  {
    id: "repo-design-md",
    name: "awesome-design-md",
    from: "VoltAgent/awesome-design-md",
    lang: "Design Tokens",
    note: "主流产品 DESIGN.md 设计令牌拆解集，网页动手前查色板与字阶。",
    url: "https://github.com/SIDADA0/awesome-design-md"
  },
  {
    id: "repo-dws",
    name: "dingtalk-workspace-cli",
    from: "DingTalk-Real-AI/dingtalk-workspace-cli",
    lang: "Go",
    note: "钉钉官方跨平台 CLI，日常 AI 表格、文档与知识库自动化交付工具。",
    url: "https://github.com/SIDADA0/dingtalk-workspace-cli"
  },
  {
    id: "repo-agent-desktop",
    name: "agent-desktop",
    from: "vercel-labs/agent-desktop",
    lang: "Rust",
    note: "面向 AI Agent 的桌面级 Computer Use 命令行工具研究。",
    url: "https://github.com/SIDADA0/agent-desktop"
  },
  {
    id: "repo-dsh",
    name: "dsh-market",
    from: "gausszhou/dsh-market",
    lang: "TypeScript",
    note: "可视化 Agent 插件与技能市场架构参考。",
    url: "https://github.com/SIDADA0/dsh-market"
  },
  {
    id: "repo-pyecharts",
    name: "pyecharts",
    from: "pyecharts/pyecharts",
    lang: "Python",
    note: "Python ECharts 可视化库，客户经营指标与健康度分析常用。",
    url: "https://github.com/SIDADA0/pyecharts"
  },
  {
    id: "repo-picasso",
    name: "Picasso",
    from: "wuba/Picasso",
    lang: "TypeScript",
    note: "设计稿转代码（D2C）插件架构学习，衔接设计工具与前端交付。",
    url: "https://github.com/SIDADA0/Picasso"
  }
];

// 履历与能力（用于关于页，严格对齐原始简历数字）
window.CAPABILITIES = [
  {
    group: "AI 运营与交付",
    en: "AI DELIVERY",
    bars: 9,
    items: ["FDE 现场陪跑落地", "千问办公 / 宜搭 / Teambition", "飞书多维表格 / Aily 智能体", "Agent 治理与标准化 Prompt", "vibecoding 全栈原型交付", "可复刻商业 AI 大赛平台（Spark Arena）"]
  },
  {
    group: "客户成功与项目管理",
    en: "CSM & PM",
    bars: 9,
    items: ["KA 全生命周期经营", "季度 QBR 与健康度预警模型", "续费规划与二次增购挖掘", "跨部门复杂协同与 SOP 搭建", "客户实操培训与带练体系"]
  },
  {
    group: "数据、设计与资质",
    en: "DATA · DESIGN · CERT",
    bars: 8,
    items: ["Power BI / Tableau 数据分析", "MasterGo / Photoshop 组件化设计", "PMP 项目管理专业人士认证", "CSPM-2 项目管理专业人员", "CET-4 · 普通话二级甲"]
  }
];

window.TIMELINE = [
  {
    period: "2026.07 – 至今",
    org: "点圈科技（钉钉生态合作伙伴）",
    role: "客户成功经理 · FDE",
    points: [
      "负责千问办公 FDE 陪跑交付，具备宜搭、Teambition、千问办公全产品线实施能力，AI 辅助将单客户交付周期缩短 70%+。",
      "主导跨国印刷集团陪跑：7 组 65 人并行，交付 20+ 项场景，跨部门数据汇总效率提升 60%+；行业峰会单场触达 50+ 家客户，转化 2 家签约。"
    ]
  },
  {
    period: "2025.08 – 2026.03",
    org: "智书企飞（飞书生态合作伙伴）",
    role: "企业效能顾问 · 业务运营中心",
    points: [
      "推进飞书多维表格 AI 与 Aily 智能体落地，主导演示与采购转化，完成 3 家企业交付并沉淀标准模板；牵头新人培养与 AI 模板考核 SOP。",
      "监控经营与活跃指标，季度 QBR 全覆盖，产品活跃度 80%+、续费率 90%，KA 客户达成 10 万元二次增购。"
    ]
  },
  {
    period: "2022.07 – 2025.05",
    org: "尽微致广（蓝湖 / MasterGo）",
    role: "客户成功经理 · KA",
    points: [
      "维护 20+ 家中大型企业（含物流 TOP3 标杆），落地「AI+原型+设计+交付」方案，推动从小规模试点扩展至产设团队规模化采购。",
      "联动产研推动 TOP100 高频需求上线，搭建 FAQ 库使问题解决时长缩短 30%+；策划春季焕新续费活动，次季增购 40 万元，业绩完成率 180%+。"
    ]
  },
  {
    period: "2021.09 – 2022.07",
    org: "和创科技（红圈）",
    role: "客户成功经理 · 运营中心",
    points: [
      "输出细分行业标准方案与项目周期计划，搭建团队奖惩机制与客户培训体系；入职 2 周挖掘增购需求，客户日活跃度提升至 75%+。"
    ]
  },
  {
    period: "2020.08 – 2021.09",
    org: "分贝通科技",
    role: "客户成功经理 · SDC",
    points: [
      "服务 40+ 企业客户，月度活跃度稳居前 10%；独立承接数据分析与 Webapp 交付，带教 3 名新人，获评年度 S 级绩效。"
    ]
  }
];

window.EDUCATION = {
  period: "2016.09 – 2020.07",
  school: "黑龙江大学",
  detail: "网络工程 · 全日制本科 · 哈尔滨"
};
