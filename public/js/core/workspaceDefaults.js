// What a new employer starts with: the default link groups and status names. One source for the local server and the web
// (a new employer made on the web is seeded from here too). Ids of the FIRST employer are the fixed ones below (so devices that seed them agree);
// every other employer gets the same rows with its own id as a prefix.
export const DEFAULT_GROUPS = [
  { id: "grp-devops", name_zh: "运维", name_en: "DevOps" },
  { id: "grp-hr", name_zh: "人事", name_en: "HR" },
  { id: "grp-project", name_zh: "项目", name_en: "Project" },
  { id: "grp-wikis", name_zh: "知识库", name_en: "Wikis" },
  { id: "grp-ai", name_zh: "AI", name_en: "AI" },
];

/** Default sub-groups (one level) under the default groups above. Wikis and AI stay flat: their entries are links. */
export const DEFAULT_SUBGROUPS = [
  { id: "grp-devops-logs", parent: "grp-devops", name_zh: "日志", name_en: "Logs" },
  { id: "grp-devops-cicd", parent: "grp-devops", name_zh: "CI/CD", name_en: "CI/CD" },
  { id: "grp-devops-monitoring", parent: "grp-devops", name_zh: "监控告警", name_en: "Monitoring" },
  { id: "grp-devops-cloud", parent: "grp-devops", name_zh: "云与集群", name_en: "Cloud & clusters" },
  { id: "grp-hr-systems", parent: "grp-hr", name_zh: "人事系统", name_en: "HR systems" },
  { id: "grp-hr-pay", parent: "grp-hr", name_zh: "薪酬与股权", name_en: "Pay & equity" },
  { id: "grp-hr-expenses", parent: "grp-hr", name_zh: "报销", name_en: "Expenses" },
  { id: "grp-hr-benefits", parent: "grp-hr", name_zh: "福利", name_en: "Benefits" },
  { id: "grp-project-repos", parent: "grp-project", name_zh: "代码仓库", name_en: "Repos" },
  { id: "grp-project-tasks", parent: "grp-project", name_zh: "任务", name_en: "Tasks" },
  { id: "grp-project-dashboards", parent: "grp-project", name_zh: "看板", name_en: "Dashboards" },
];

/** Default status names: the four stages, and the tenant statuses (the first four of them stand for Not started / In development / Ready to go live / Live). */
export const DEFAULT_ENUMS = [
  ["initiated", "启动中", "Initiated"], ["building", "开发中", "Building"], ["released", "已发布", "Released"], ["live", "已上线", "Live"],
].flatMap(([base, zh, en], i) => [
  { id: `st-${base}`, domain: "stage", base, name_zh: zh, name_en: en, sort: (i + 1) * 10 },
  { id: `ts-${base}`, domain: "tenant_stage", base, name_zh: base === "released" ? "待上线" : zh, name_en: base === "released" ? "Ready to go live" : en, sort: (i + 1) * 10 },
]);

/** Extra default tenant statuses. */
export const EXTRA_TENANT_ENUMS = [
  { id: "ts-requirements", base: "initiated", name_zh: "需求确认", name_en: "Requirements", sort: 15 },
  { id: "ts-testing", base: "building", name_zh: "测试中", name_en: "Testing", sort: 25 },
  { id: "ts-hold", base: "initiated", name_zh: "暂停", name_en: "On hold", sort: 50 },
  { id: "ts-retired", base: "live", name_zh: "已完成/下线", name_en: "Retired", sort: 60 },
];

/** The rows a new employer `ws` starts with, ready to save. */
export function seedRows(ws) {
  const id = (x) => `${ws}-${x}`;
  const group = (g, parent, i) => ({ id: id(g.id), name_zh: g.name_zh, name_en: g.name_en, parent_id: parent ? id(parent) : null, enabled: 1, sort: (i + 1) * 10, workspace_id: ws });
  const option = (e, domain) => ({ id: id(e.id), domain: e.domain || domain, base: e.base, name_zh: e.name_zh, name_en: e.name_en, enabled: 1, sort: e.sort, workspace_id: ws });
  return {
    link_group: [...DEFAULT_GROUPS.map((g, i) => group(g, null, i)), ...DEFAULT_SUBGROUPS.map((g, i) => group(g, g.parent, i))],
    enum_option: [...DEFAULT_ENUMS.map((e) => option(e)), ...EXTRA_TENANT_ENUMS.map((e) => option(e, "tenant_stage"))],
  };
}
