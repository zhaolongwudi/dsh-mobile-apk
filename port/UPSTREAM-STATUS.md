# 移植插件上游状态

> 本文件由 `port/tools/upstream-watch.mjs` 自动生成并在推送时覆盖，勿手改。

- 巡检时间：**2026-12-09 18:17:46 +08:00**
- 目标仓库：`zhaolongwudi/dsh-mobile-apk@main`（`port/` 目录）
- 本次结论：**现装体检无 FAIL**，上游有新版 1 个，其中 1 个可否直接升

## 一、总表

| kit | 本机钉住 | 上游最新 | 上游状态 | 现装体检 | overlay 漂移 | 可移植性 |
|---|---|---|---|---|---|---|
| `dsh-memento` | 0.5.30 | — | RETIRED | 跳过 | — | — |
| `dsh-purge` | 1.7.26 | 1.7.26 | CURRENT | OK | — | — |
| `jet-hub` | 2.44.261204 | 2.48.261208 | OUTDATED | OK | 1 缺 | READY |
| `meow-memory` | 0.33.6 | 0.33.6 | CURRENT | OK（WARN 4） | 0 缺 | — |

## 二、二次复核明细

### dsh-memento

- 包：`dsh-memento`，本机 `0.5.30`，上游 `—`（已由 meow-memory 取代，不再跟踪）

### dsh-purge

- 包：`dsh-purge-community`，本机 `1.7.26`，上游 `1.7.26`（与上游一致）
- 上游仓库最新提交：`a4e6c518` 2026-11-30T14:20:30Z Release 1.7.26: recover reasoning-only responses, NEXT exclusions, migration boundaries
- 现装体检：rc=0，FAIL 0 / WARN 0

### jet-hub

- 包：`dsh-providers-hub`，本机 `2.44.261204`，上游 `2.48.261208`（上游 2.48.261208 > 本机 2.44.261204）
- 现装体检：rc=0，FAIL 0 / WARN 0
- overlay 结构：1 个文件，缺失 1（mobile.css）
- 上游试移植：**READY** —— 无补丁（纯载荷型 kit），按包内容与运行时直检；语法/结构测试/真实导入通过
  - 语法 `lib/index.js`：OK
  - 真实导入（在 profile 内 import 一次）：PASS EXPORTS 8

### meow-memory

- 包：`meow-memory`，本机 `0.33.6`，上游 `0.33.6`（与上游一致）
- 上游仓库最新提交：`1c49db2b` 2026-12-04T17:37:31Z chore: release 0.33.6 — #127 压缩后重注入开关（reinject 默认开/热生效）
- 现装体检：rc=0，FAIL 0 / WARN 4 / 共 27 项
- overlay 结构：2 个文件，缺失 0

## 三、复查口径

「无 bug、修复可用」由两路独立证据合成，任一不足都算未确认：

1. **静态**：上游包解包后，kit 的补丁在 `patch --dry-run` 全通过才算「可移植」；随后 `node --check` 与 kit 自带结构断言（如 `test-settings-ui.mjs`）必须同时通过。
2. **运行时**：已装包跑 kit 自己的 `port.sh verify`，FAIL 必须为 0；WARN 逐条列在明细里，不吞。

只升「可移植性 = READY」的 kit；`NEEDS-PORT` 一律人工重制补丁后重跑本巡检。
