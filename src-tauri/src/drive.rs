// Google sign-in for Drive sync: loopback redirect with PKCE. Tokens live in the OS credential
// store. The renderer only ever sees short-lived access tokens.
use base64::{engine::general_purpose::URL_SAFE_NO_PAD as B64, Engine};
use rand::RngCore;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;

const SCOPE: &str = "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly";

#[derive(Serialize, Deserialize, Clone)]
struct Tokens {
    refresh: String,
    access: String,
    exp: u64,
}

#[derive(Deserialize)]
struct Cfg {
    #[serde(rename = "clientId")]
    client_id: String,
    #[serde(rename = "clientSecret", default)]
    client_secret: String,
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

fn config(app: &AppHandle) -> Option<Cfg> {
    if let Ok(id) = std::env::var("VOXEL_GOOGLE_CLIENT_ID") {
        return Some(Cfg { client_id: id, client_secret: std::env::var("VOXEL_GOOGLE_CLIENT_SECRET").unwrap_or_default() });
    }
    if let Some(id) = option_env!("VOXEL_GOOGLE_CLIENT_ID") {
        if !id.is_empty() {
            return Some(Cfg { client_id: id.to_string(), client_secret: option_env!("VOXEL_GOOGLE_CLIENT_SECRET").unwrap_or("").to_string() });
        }
    }
    let dir = app.path().app_data_dir().ok()?;
    let txt = std::fs::read_to_string(dir.join("google-oauth.json")).ok()?;
    serde_json::from_str(&txt).ok()
}

fn entry() -> Result<keyring::Entry, String> {
    keyring::Entry::new("Voxel", "google-drive").map_err(|e| e.to_string())
}
fn load() -> Option<Tokens> {
    serde_json::from_str(&entry().ok()?.get_password().ok()?).ok()
}
fn save(t: &Tokens) -> Result<(), String> {
    entry()?.set_password(&serde_json::to_string(t).map_err(|e| e.to_string())?).map_err(|e| e.to_string())
}

fn rnd(n: usize) -> String {
    let mut b = vec![0u8; n];
    rand::thread_rng().fill_bytes(&mut b);
    B64.encode(b)
}

async fn token_call(c: &Cfg, form: Vec<(&str, String)>) -> Result<serde_json::Value, String> {
    let mut f = form;
    f.push(("client_id", c.client_id.clone()));
    if !c.client_secret.is_empty() {
        f.push(("client_secret", c.client_secret.clone()));
    }
    let r = reqwest::Client::new().post("https://oauth2.googleapis.com/token").form(&f).send().await.map_err(|e| e.to_string())?;
    let ok = r.status().is_success();
    let j: serde_json::Value = r.json().await.map_err(|e| e.to_string())?;
    if !ok {
        return Err(j["error_description"].as_str().or(j["error"].as_str()).unwrap_or("token error").to_string());
    }
    Ok(j)
}

#[tauri::command]
pub fn drive_status(app: AppHandle) -> serde_json::Value {
    serde_json::json!({ "configured": config(&app).is_some(), "connected": load().is_some() })
}

#[tauri::command]
pub async fn drive_connect(app: AppHandle) -> serde_json::Value {
    match connect(&app).await {
        Ok(()) => serde_json::json!({ "ok": true }),
        Err(e) => serde_json::json!({ "ok": false, "error": e }),
    }
}

async fn connect(app: &AppHandle) -> Result<(), String> {
    let c = config(app).ok_or("not-configured")?;
    let verifier = rnd(32);
    let challenge = B64.encode(Sha256::digest(verifier.as_bytes()));
    let state = rnd(12);
    let ln = TcpListener::bind("127.0.0.1:0").await.map_err(|e| e.to_string())?;
    let port = ln.local_addr().map_err(|e| e.to_string())?.port();
    let redirect = format!("http://127.0.0.1:{port}/cb");
    let url = format!(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id={}&redirect_uri={}&response_type=code&scope={}&code_challenge={}&code_challenge_method=S256&state={}&access_type=offline&prompt=consent",
        enc(&c.client_id), enc(&redirect), enc(SCOPE), challenge, state
    );
    tauri_plugin_opener::open_url(url, None::<&str>).map_err(|e| e.to_string())?;
    let code = tokio::time::timeout(std::time::Duration::from_secs(180), async {
        loop {
            let (mut s, _) = ln.accept().await.map_err(|e| e.to_string())?;
            let mut buf = vec![0u8; 4096];
            let n = s.read(&mut buf).await.map_err(|e| e.to_string())?;
            let req = String::from_utf8_lossy(&buf[..n]).to_string();
            let path = req.split_whitespace().nth(1).unwrap_or("").to_string();
            if !path.starts_with("/cb") {
                let _ = s.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n").await;
                continue;
            }
            let body = "<body style=\"font:15px system-ui;background:#17181c;color:#eee;display:grid;place-items:center;height:100vh\">Voxel is connected. You can close this tab.</body>";
            let _ = s.write_all(format!("HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: {}\r\n\r\n{}", body.len(), body).as_bytes()).await;
            let q = path.splitn(2, '?').nth(1).unwrap_or("");
            let get = |k: &str| q.split('&').find_map(|p| p.strip_prefix(&format!("{k}="))).map(|v| v.to_string());
            if get("state").as_deref() == Some(state.as_str()) {
                if let Some(code) = get("code") {
                    return Ok::<String, String>(code);
                }
            }
            return Err("cancelled".to_string());
        }
    })
    .await
    .map_err(|_| "timeout".to_string())??;
    let j = token_call(&c, vec![("grant_type", "authorization_code".into()), ("code", code), ("code_verifier", verifier), ("redirect_uri", redirect)]).await?;
    save(&Tokens {
        refresh: j["refresh_token"].as_str().unwrap_or("").to_string(),
        access: j["access_token"].as_str().unwrap_or("").to_string(),
        exp: now() + j["expires_in"].as_u64().unwrap_or(3600).saturating_sub(60),
    })
}

fn enc(s: &str) -> String {
    s.bytes().map(|b| if b.is_ascii_alphanumeric() || b"-_.~".contains(&b) { (b as char).to_string() } else { format!("%{:02X}", b) }).collect()
}

#[tauri::command]
pub async fn drive_token(app: AppHandle) -> Result<String, String> {
    let t = load().ok_or("not-connected")?;
    if now() < t.exp {
        return Ok(t.access);
    }
    let c = config(&app).ok_or("not-configured")?;
    let j = match token_call(&c, vec![("grant_type", "refresh_token".into()), ("refresh_token", t.refresh.clone())]).await {
        Ok(j) => j,
        Err(e) => {
            let low = e.to_lowercase();
            if low.contains("expired") || low.contains("revoked") || low.contains("invalid_grant") {
                if let Ok(en) = entry() {
                    let _ = en.delete_credential();
                }
                return Err("reconnect".to_string());
            }
            return Err(e);
        }
    };
    let access = j["access_token"].as_str().ok_or("token error")?.to_string();
    save(&Tokens { refresh: t.refresh, access: access.clone(), exp: now() + j["expires_in"].as_u64().unwrap_or(3600).saturating_sub(60) })?;
    Ok(access)
}

#[tauri::command]
pub fn drive_disconnect() -> bool {
    if let Ok(e) = entry() {
        let _ = e.delete_credential();
    }
    true
}
