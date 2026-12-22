use tauri::Manager;
use tauri_plugin_updater::UpdaterExt;

fn log(msg: &str) {
    use std::io::Write;
    if let Ok(mut f) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(std::env::temp_dir().join("tuce-updater.log"))
    {
        let _ = writeln!(f, "{} {}", chrono_stamp(), msg);
    }
}
fn chrono_stamp() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    std::panic::set_hook(Box::new(|info| {
        log(&format!("PANIC: {info}"));
    }));
    log("app start");
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                log("updater task start");
                let updater = match handle.updater() {
                    Ok(u) => u,
                    Err(e) => {
                        log(&format!("updater init err: {e}"));
                        return;
                    }
                };
                match updater.check().await {
                    Ok(Some(update)) => {
                        log(&format!("update available: {}", update.version));
                        let r = update.download_and_install(|_c, _l| {}, || log("download finished")).await;
                        match r {
                            Ok(_) => {
                                log("installed, restarting");
                                handle.restart();
                            }
                            Err(e) => log(&format!("install failed: {e}")),
                        }
                    }
                    Ok(None) => log("up to date"),
                    Err(e) => log(&format!("check failed: {e}")),
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
