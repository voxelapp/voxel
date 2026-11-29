mod drive;
use tauri::Manager;
#[cfg(desktop)]
use std::sync::Mutex;
#[cfg(desktop)]
use tauri_plugin_updater::UpdaterExt;

#[cfg(desktop)]
type Pending = Mutex<Option<(tauri_plugin_updater::Update, Vec<u8>)>>;

#[cfg(desktop)]
async fn check_loop(app: tauri::AppHandle) {
    loop {
        if let Ok(updater) = app.updater() {
            if let Ok(Some(update)) = updater.check().await {
                if let Ok(bytes) = update.download(|_, _| {}, || {}).await {
                    if let Some(p) = app.try_state::<Pending>() {
                        *p.lock().unwrap() = Some((update, bytes));
                    }
                }
            }
        }
        tokio::time::sleep(std::time::Duration::from_secs(6 * 3600)).await;
    }
}

#[cfg(desktop)]
#[derive(serde::Serialize)]
struct UpdInfo { version: String, notes: Option<String> }

#[cfg(desktop)]
#[tauri::command]
async fn update_check(app: tauri::AppHandle) -> Result<Option<UpdInfo>, String> {
    if let Some(p) = app.try_state::<Pending>() {
        if let Some((u, _)) = p.lock().unwrap().as_ref() {
            return Ok(Some(UpdInfo { version: u.version.clone(), notes: u.body.clone() }));
        }
    }
    let updater = app.updater().map_err(|e| e.to_string())?;
    match updater.check().await.map_err(|e| e.to_string())? {
        None => Ok(None),
        Some(u) => {
            let bytes = u.download(|_, _| {}, || {}).await.map_err(|e| e.to_string())?;
            let info = UpdInfo { version: u.version.clone(), notes: u.body.clone() };
            if let Some(p) = app.try_state::<Pending>() { *p.lock().unwrap() = Some((u, bytes)); }
            Ok(Some(info))
        }
    }
}

#[cfg(desktop)]
#[tauri::command]
fn update_install(app: tauri::AppHandle) -> Result<(), String> {
    let taken = app.try_state::<Pending>().and_then(|p| p.lock().unwrap().take());
    match taken {
        None => Err("No update is ready".into()),
        Some((u, bytes)) => { u.install(bytes).map_err(|e| e.to_string())?; app.restart() }
    }
}

#[cfg(not(desktop))]
#[tauri::command]
async fn update_check() -> Result<Option<()>, String> { Ok(None) }
#[cfg(not(desktop))]
#[tauri::command]
fn update_install() -> Result<(), String> { Err("Not supported".into()) }

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut b = tauri::Builder::default();
    #[cfg(desktop)]
    {
        b = b
            .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.unminimize();
                    let _ = w.show();
                    let _ = w.set_focus();
                }
            }))
            .plugin(tauri_plugin_updater::Builder::new().build())
            .manage::<Pending>(Mutex::new(None))
            .setup(|app| {
                if !cfg!(debug_assertions) {
                    tauri::async_runtime::spawn(check_loop(app.handle().clone()));
                }
                Ok(())
            });
    }
    #[cfg(target_os = "android")]
    {
        b = b.plugin(tauri_plugin_blocker::init());
    }
    let app = b
        .invoke_handler(tauri::generate_handler![update_check, update_install, drive::drive_status, drive::drive_connect, drive::drive_token, drive::drive_disconnect])
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .build(tauri::generate_context!())
        .expect("error while building Voxel");
    app.run(|_h, _e| {
        // Install a downloaded update when the app closes.
        #[cfg(desktop)]
        if let tauri::RunEvent::Exit = _e {
            if let Some(p) = _h.try_state::<Pending>() {
                if let Some((u, bytes)) = p.lock().unwrap().take() {
                    let _ = u.install(bytes);
                }
            }
        }
    });
}
