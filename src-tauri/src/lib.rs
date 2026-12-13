//! 桌面壳保持最小：只负责开窗并加载前端产物。
//! 业务逻辑（数据、评分、估值）都在前端 TypeScript 侧，Rust 不承载业务。

mod commands;

use tauri::webview::PageLoadEvent;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::search_stock,
            commands::fetch_statements,
            commands::fetch_market,
            commands::fetch_a_market,
            commands::fetch_company,
            commands::fetch_hk_statements
        ])
        // 页面加载日志：桌面端出白屏时，先看这一行有没有打出来。
        .on_page_load(|_webview, payload| {
            if payload.event() == PageLoadEvent::Finished {
                println!("[specScale] page loaded: {}", payload.url());
            }
        })
        .run(tauri::generate_context!())
        .expect("specScale 启动失败");
}
