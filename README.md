# Trace｜溯源

一个可用于任意研究主题的证据网络工作台。

Trace 不替你写一篇无法追问来源的报告。它把任何网页、正文、会议纪要或数据文件转成可编辑证据，再由研究者组织成：

```text
Source 信源 → Evidence 证据 → Claim 判断 → Conclusion 结论
```

每个节点均保留来源、口径、时间、范围、状态和操作历史。

## 启动

```bash
npm install
npm run setup
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。默认是空白工作区，不包含固定行业案例。

`npm run setup` 会生成 Prisma Client、创建 SQLite 数据库并初始化空白工作区。需要清空所有内容时运行：

```bash
npm run db:seed
```

## 实际使用流程

### 1. 添加任意信源

进入“信源摄取”，可以：

- 填写公开网页 URL；
- 粘贴任意正文；
- 上传 `.md`、`.txt`、`.csv` 或文本文件；
- 同时提供 URL、正文和附件。

系统会生成结构化证据候选。你可以逐条勾选并修改：

- 指标键；
- 数据值与单位；
- 统计口径；
- 时间范围；
- 适用范围；
- 原文定位。

填写信源标题、机构、类型、发布日期和基础可信度后，点击“确认所选证据并入库”。这一步会真实写入 SQLite，不是临时前端状态。

### 2. 用证据创建判断

进入“验证工作台”，选择一条或多条证据，填写判断内容、类型与适用范围。

估算、预测类判断必须填写假设，否则前后端都会拒绝创建或升级。

### 3. 用判断创建结论

切换到“判断 → 结论”，选择一个或多个判断，填写结论标题、陈述和责任人。创建结果默认处于“待核”。

### 4. 人工审核

研究者可确认或驳回判断和结论。所有操作记录操作人、时间和备注。只有“已验证”结论可从导出接口单独导出。

### 5. 查看和追问

- “研究报告”展示动态生成的结论；
- 点击结论进入 React Flow 证据地图；
- 点击任意节点查看来源、统计口径、原文定位与可信度评分；
- 相同指标、时间和范围的数据差异超过 15% 时自动标记冲突，系统不会自动替用户选择结果。

### 6. 信源更新与重审

点击 Source 节点可模拟或记录信源更新。后端从 Source 开始沿依赖关系反向传播到 Evidence、Claim、Conclusion，创建 UpdateEvent，并把受影响的已验证结论回退为待核。

## LLM 配置

不配置模型也能使用：本地抽取器会按句拆分内容、识别数值和预测语义，生成可人工修改的候选。

如需更强的语义抽取，在 `.env.local` 配置兼容 OpenAI Chat Completions 的服务：

```env
OPENAI_API_KEY=your_key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

LLM 被强制使用严格 JSON Schema 输出，并经过 Zod 二次校验，不解析自由文本。调用失败会自动回退本地抽取。

## 关键 API

```text
POST /api/ingest                 读取任意内容并生成结构化候选
POST /api/ingest/commit          人工确认后写入 Source 与 Evidence
POST /api/nodes                  创建 Claim 或 Conclusion 及关系边
POST /api/review                 人工审核与状态门禁
POST /api/update                 信源更新与影响传导
GET  /api/data                   获取整个工作区
GET  /api/chain/:id              查询结论完整证据链
GET  /api/reverse/:type/:id      反向查询上层依赖
GET  /api/source/:id             查询信源产出的全部证据
GET  /api/export                 导出机器可读证据网络
```

## 验证

```bash
npm run db:seed
npm run build
```

构建通过即完成 TypeScript 检查、API 路由编译和生产页面生成。

## 代码结构

```text
app/page.tsx                     通用摄取、组织、审核、报告与证据地图
app/api/ingest/                  内容抽取与确认入库
app/api/nodes/                   动态创建判断、结论和关系
app/api/review/                  状态机及假设门禁
app/api/update/                  更新影响传导
lib/engine.ts                    评分、冲突、链路和影响计算
lib/db.ts                        Prisma 数据访问与空白安全降级
prisma/schema.prisma             SQLite 数据模型
prisma/seed.ts                   空白工作区初始化
```
