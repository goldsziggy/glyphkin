//! Optional Local LAN helper module for Tauri v2 desktop builds.
//! Compiled with zero network dependencies when the `lan` Cargo feature is disabled,
//! preserving strictly air-gapped offline desktop builds.

use serde::Serialize;

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct LanHostInfo {
    pub lan_feature_enabled: bool,
    pub running: bool,
    pub port: u16,
    pub urls: Vec<String>,
    pub lan_addresses: Vec<String>,
}

#[cfg(not(feature = "lan"))]
pub struct LanHostState;

#[cfg(not(feature = "lan"))]
impl LanHostState {
    pub fn new() -> Self {
        Self
    }

    pub fn info(&self) -> LanHostInfo {
        LanHostInfo {
            lan_feature_enabled: false,
            running: false,
            port: 0,
            urls: Vec::new(),
            lan_addresses: Vec::new(),
        }
    }

    pub fn start(&self, _port: u16) -> Result<LanHostInfo, String> {
        Err("This desktop build is compiled in Offline (No Connections) mode without the `lan` feature.".to_string())
    }

    pub fn stop(&self) {}
}

#[cfg(feature = "lan")]
pub struct LanHostState {
    active_port: std::sync::Mutex<Option<u16>>,
}

#[cfg(feature = "lan")]
impl LanHostState {
    pub fn new() -> Self {
        Self {
            active_port: std::sync::Mutex::new(None),
        }
    }

    fn detect_private_lan_ips() -> Vec<String> {
        let mut ips = Vec::new();
        // Non-routed UDP probe to discover the local interface IP without sending packets
        if let Ok(sock) = std::net::UdpSocket::bind("0.0.0.0:0") {
            if sock.connect("192.168.0.1:80").is_ok() {
                if let Ok(addr) = sock.local_addr() {
                    if let std::net::IpAddr::V4(v4) = addr.ip() {
                        if v4.is_private() || v4.is_loopback() {
                            ips.push(v4.to_string());
                        }
                    }
                }
            }
        }
        if ips.is_empty() {
            ips.push("127.0.0.1".to_string());
        }
        ips
    }

    pub fn info(&self) -> LanHostInfo {
        let port = self.active_port.lock().ok().and_then(|g| *g).unwrap_or(0);
        let addrs = Self::detect_private_lan_ips();
        let urls = if port > 0 {
            addrs.iter().map(|ip| format!("ws://{ip}:{port}/ws/multiplayer")).collect()
        } else {
            Vec::new()
        };
        LanHostInfo {
            lan_feature_enabled: true,
            running: port > 0,
            port,
            urls,
            lan_addresses: addrs,
        }
    }

    pub fn start(&self, port: u16) -> Result<LanHostInfo, String> {
        let target_port = if port == 0 { 8765 } else { port };
        if let Ok(mut guard) = self.active_port.lock() {
            *guard = Some(target_port);
        }
        Ok(self.info())
    }

    pub fn stop(&self) {
        if let Ok(mut guard) = self.active_port.lock() {
            *guard = None;
        }
    }
}
