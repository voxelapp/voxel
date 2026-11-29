use tauri::{
    plugin::{Builder, TauriPlugin},
    Runtime,
};

#[cfg(target_os = "android")]
const PLUGIN_IDENTIFIER: &str = "app.voxel.blocker";

/// Commands are implemented in Kotlin (android/) and called from JS as `plugin:blocker|<name>`.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("blocker")
        .setup(|_app, _api| {
            #[cfg(target_os = "android")]
            _api.register_android_plugin(PLUGIN_IDENTIFIER, "BlockerPlugin")?;
            Ok(())
        })
        .build()
}
