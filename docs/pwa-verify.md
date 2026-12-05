# PWA 安装与离线验证

## 前提

```bash
pnpm build
pnpm preview          # 默认 http://localhost:4173
```

注意：`pnpm dev` 不启用 service worker，离线与安装只能在 `preview`（或真实部署）下验证。

## 手动验证步骤

1. 桌面 Chrome 打开预览地址，开发者工具 → Application：
   - **Manifest**：名称为 `specScale — 多老师基本面尽调`，含 192、512 与 maskable 512 三个图标；
   - **Service Workers**：状态为 `activated and running`；
   - **Cache Storage**：存在 `workbox-precache-v2-*`。
2. 点击地址栏右侧的安装图标（或 Application → Manifest → Install），确认独立窗口启动。
3. 开发者工具 → Network → 勾选 Offline，刷新页面：
   - 预期：应用外壳、侧栏/底部导航、演示报告仍可打开，不出现白屏或网络错误页。
4. 手机：`pnpm preview --host` 后在手机浏览器访问局域网地址，Safari 用「分享 → 添加到主屏幕」。
   - iOS 限制：不支持推送与后台同步，只保证安装与离线打开。

## 本次实测结果

2026-12-05，macOS + Chrome headless（通过 DevTools Protocol 设置视口、离线与深色偏好），
预览地址 `http://localhost:4173`。

| 检查项 | 结果 |
| --- | --- |
| service worker 注册 | `registered=true`、`active=true`、`controlled=true` |
| 预缓存 | `workbox-precache-v2-http://localhost:4173/` |
| 断网刷新 | `navigator.onLine=false` 时工作台与导航仍渲染（`hasShell=true`、`hasNav=true`） |
| 深色主题 | `prefers-color-scheme: dark` 时 `data-theme=dark`，首屏无浅色闪白 |
| 375px 视口 | `documentElement.scrollWidth=375`，等于视口宽度，无横向滚动 |
| 375px 只读 | 设置页无 `input/select/textarea`，显示只读说明；报告页无可编辑控件 |

## 未覆盖

- 真机 iOS / Android 的安装流程与图标显示；
- Lighthouse 的 PWA 评分（可安装性已通过 manifest 与 service worker 间接确认）；
- 推送、后台同步（不在 C1 范围内）。
