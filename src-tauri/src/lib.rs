mod lan;
mod steam;

use lan::{LanHostInfo, LanHostState};
use serde::Serialize;
use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use steam::SteamBridge;
use tauri::{AppHandle, Manager, State};

struct AppState {
    steam: SteamBridge,
    lan: LanHostState,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PlatformInfo {
    desktop: bool,
    steam_enabled: bool,
    steam_user_name: Option<String>,
    save_dir: Option<String>,
    os: String,
}

fn resolve_saves_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Unable to resolve app_data_dir: {e}"))?;
    let saves_dir = base.join("saves");
    fs::create_dir_all(&saves_dir)
        .map_err(|e| format!("Unable to create saves directory: {e}"))?;
    Ok(saves_dir)
}

fn slot_file_path(app: &AppHandle, slot_id: u8) -> Result<PathBuf, String> {
    if !(1..=10).contains(&slot_id) {
        return Err(format!("Invalid save slot id: {slot_id}"));
    }
    Ok(resolve_saves_dir(app)?.join(format!("slot_{slot_id}.json")))
}

fn active_slot_path(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(resolve_saves_dir(app)?.join("active_slot.json"))
}

fn atomic_write_string(path: &PathBuf, contents: &str) -> Result<(), String> {
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, contents).map_err(|e| format!("Failed writing temp save file: {e}"))?;
    fs::rename(&tmp, path).map_err(|e| format!("Failed finalizing save file: {e}"))?;
    Ok(())
}

#[tauri::command]
fn get_platform_info(app: AppHandle, state: State<'_, AppState>) -> PlatformInfo {
    let save_dir = resolve_saves_dir(&app)
        .ok()
        .map(|p| p.to_string_lossy().to_string());
    PlatformInfo {
        desktop: true,
        steam_enabled: state.steam.is_active(),
        steam_user_name: state.steam.user_name(),
        save_dir,
        os: std::env::consts::OS.to_string(),
    }
}

#[tauri::command]
fn read_save_slot(app: AppHandle, slot_id: u8) -> Result<Option<String>, String> {
    let path = slot_file_path(&app, slot_id)?;
    if !path.exists() {
        return Ok(None);
    }
    fs::read_to_string(path)
        .map(Some)
        .map_err(|e| format!("Failed reading save slot {slot_id}: {e}"))
}

#[tauri::command]
fn write_save_slot(app: AppHandle, slot_id: u8, payload: String) -> Result<bool, String> {
    let path = slot_file_path(&app, slot_id)?;
    atomic_write_string(&path, &payload)?;
    Ok(true)
}

#[tauri::command]
fn delete_save_slot(app: AppHandle, slot_id: u8) -> Result<bool, String> {
    let path = slot_file_path(&app, slot_id)?;
    if path.exists() {
        fs::remove_file(path).map_err(|e| format!("Failed deleting save slot {slot_id}: {e}"))?;
    }
    Ok(true)
}

#[tauri::command]
fn read_active_slot(app: AppHandle) -> Result<Option<u8>, String> {
    let path = active_slot_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    let raw = fs::read_to_string(path).unwrap_or_default();
    let parsed: Option<u8> = serde_json::from_str::<Value>(&raw)
        .ok()
        .and_then(|v| v.get("activeSlotId").and_then(|n| n.as_u64()))
        .and_then(|n| u8::try_from(n).ok())
        .filter(|&n| (1..=10).contains(&n));
    Ok(parsed)
}

#[tauri::command]
fn write_active_slot(app: AppHandle, slot_id: u8) -> Result<(), String> {
    if !(1..=10).contains(&slot_id) {
        return Err(format!("Invalid save slot id: {slot_id}"));
    }
    let path = active_slot_path(&app)?;
    let body = serde_json::json!({ "activeSlotId": slot_id }).to_string();
    atomic_write_string(&path, &body)
}

#[tauri::command]
fn get_fullscreen(window: tauri::Window) -> Result<bool, String> {
    window.is_fullscreen().map_err(|e| e.to_string())
}

#[tauri::command]
fn set_fullscreen(window: tauri::Window, fullscreen: bool) -> Result<bool, String> {
    window
        .set_fullscreen(fullscreen)
        .map_err(|e| e.to_string())?;
    window.is_fullscreen().map_err(|e| e.to_string())
}

#[tauri::command]
fn exit_app(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
fn report_milestone(
    state: State<'_, AppState>,
    milestone_type: String,
    payload_json: String,
) -> Result<(), String> {
    let payload: Value = serde_json::from_str(&payload_json).unwrap_or(Value::Null);
    state.steam.report_milestone(&milestone_type, &payload);
    Ok(())
}

#[tauri::command]
fn get_lan_info(state: State<'_, AppState>) -> LanHostInfo {
    state.lan.info()
}

#[tauri::command]
fn start_lan_host(state: State<'_, AppState>, port: Option<u16>) -> Result<LanHostInfo, String> {
    state.lan.start(port.unwrap_or(8765))
}

#[tauri::command]
fn stop_lan_host(state: State<'_, AppState>) {
    state.lan.stop();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let steam_bridge = SteamBridge::init();
    let lan_state = LanHostState::new();
    tauri::Builder::default()
        .manage(AppState {
            steam: steam_bridge,
            lan: lan_state,
        })
        .invoke_handler(tauri::generate_handler![
            get_platform_info,
            read_save_slot,
            write_save_slot,
            delete_save_slot,
            read_active_slot,
            write_active_slot,
            get_fullscreen,
            set_fullscreen,
            exit_app,
            report_milestone,
            get_lan_info,
            start_lan_host,
            stop_lan_host,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Glyphkin desktop runtime");
}
