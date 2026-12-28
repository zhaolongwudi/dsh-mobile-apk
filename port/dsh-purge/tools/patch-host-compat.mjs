#!/usr/bin/env node
// patch-host-compat.mjs —— 宿主 0.4.0-rc.1 兼容修正（只动插件自己的状态判定逻辑）
//
// 背景（2026-12-29 实测，宿主 dsh 0.4.0-rc.1 / dsh-purge-community 1.9.6）：
//   上游补丁表里两条旧前端补丁
//     #56 REWIND_HIDE_CUT_ONLY         REWIND 只藏被撤掉的那一轮
//     #77 REWIND_DROP_SENT_ON_APPEND   回退标记到达时立刻拿掉已发送消息
//   锚的是 0.3 的 conversation-client（tab 缩进、isRewindMarker / hidden.add /
//   rewindVisibleEntries）。0.4 起 conversation-client 改成 surfaceOp / sourceEventSeqs
//   原生投影（空格缩进），旧 rewind 标记链整段移除，两条补丁永远 drifted：
//     selfcheck:「回退不残留」broken [{56 drifted},{77 drifted}]（applied 57/60）
//   尽管它们 optional:true，粗粒度状态机仍把 drifted 算 broken → apply 无法收口。
//
// 修法：在 lib/core.js 的 sessionPatchDisposition 里加一条「正证据」disposition：
// 读到 conversation-client 已经是 0.4 的 surface 形态（有 surfaceOp + replaceWindow，
// 且已没有 isRewindMarker / hidden.add(event.seq)）时，把 #56/#77 记为 na 并写明理由；
// 旧宿主/升级中间态（证据不足或读不到）不改判，仍按原补丁状态报告漂移，不漏判。
//
// 用法（幂等，--check 只判定不改）：
//   node tools/patch-host-compat.mjs <pkg-dir> [--check]
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const pkg = process.argv[2]
const checkOnly = process.argv.includes("--check")
if (!pkg) { console.error("usage: node patch-host-compat.mjs <pkg-dir> [--check]"); process.exit(2) }

const FILE = "lib/core.js"
const MARKER = "[dsh-purge port] host-compat: 宿主 0.4 surface 投影"
const REASON = "宿主 0.4 conversation-client 改用 surfaceOp 原生投影，旧 rewind 标记链已移除"
const ANCHOR = "  if (![91, 72].includes(patch.id)) return;"

const BLOCK = `  if (patch.id === 56 || patch.id === 77) {
    // ${MARKER}
    // 只在读到正证据时判 na：conversation-client 已是 surfaceOp 投影、旧 rewind 标记链已移除。
    const targets = pathsOf(files, "conversation-client");
    if (targets.length === 1) {
      try {
        const client = asLf(await loadText(targets[0]));
        const nativeSurface = client.includes("surfaceOp !== void 0")
          && client.includes("replaceWindow(entries, hasMore)")
          && !client.includes("isRewindMarker")
          && !client.includes("hidden.add(event.seq)");
        if (nativeSurface) return { path: targets[0], reason: "${REASON}" };
      } catch { /* 读不到目标按常规补丁状态报告 */ }
    }
    return;
  }
`

const file = join(pkg, FILE)
const text = readFileSync(file, "utf8")
const results = []
let missing = 0

if (text.includes(MARKER)) {
  results.push(`OK    ${FILE}  host-compat disposition 已在位`)
} else if (text.includes(ANCHOR)) {
  if (checkOnly) {
    results.push(`MISS  ${FILE}  缺 host-compat disposition（宿主 0.4 下 #56/#77 会被判 drifted）`)
    missing += 1
  } else {
    writeFileSync(file, text.replace(ANCHOR, BLOCK + ANCHOR))
    results.push(`OK    ${FILE}  host-compat disposition 已加入（#56/#77 在 0.4 surface 投影下判 na）`)
  }
} else {
  console.error(`patch-host-compat: ${FILE} 缺 sessionPatchDisposition 锚点（上游改了 sessionPatchDisposition？）`)
  process.exit(1)
}

for (const line of results) console.log(line)
if (checkOnly && missing > 0) process.exit(1)
process.exit(0)
