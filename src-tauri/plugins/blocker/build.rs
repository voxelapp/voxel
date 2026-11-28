const COMMANDS: &[&str] = &["status", "settings", "apps", "rules", "usage"];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).android_path("android").build();
}
