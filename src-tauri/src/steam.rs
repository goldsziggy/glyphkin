use serde_json::Value;

/// Maps Glyphkin neutral `hostBus` milestone events (shared with XploreOS)
/// directly to Steamworks Achievement IDs when compiled with `--features steam`.
#[cfg_attr(not(feature = "steam"), allow(dead_code))]
pub fn resolve_achievement_ids(milestone_type: &str, payload: &Value) -> Vec<String> {
    let mut ids = Vec::new();
    match milestone_type {
        "battle_won" => ids.push("ACH_FIRST_VICTORY".to_string()),
        "monster_caught" => ids.push("ACH_FIRST_BIND".to_string()),
        "pristine_bond" => ids.push("ACH_PRISTINE_BOND".to_string()),
        "boss_defeated" => ids.push("ACH_SCRIBE_MASTER".to_string()),
        "trainer_defeated" => ids.push("ACH_FIRST_TRAINER".to_string()),
        "accuracy_95_streak" => ids.push("ACH_CLEAN_STREAK_95".to_string()),
        "act_cleared" => ids.push("ACH_ACT_CLEARED".to_string()),
        "run_completed" => ids.push("ACH_EXPEDITION_VICTOR".to_string()),
        "worthiness_rank_up" => ids.push("ACH_WORTHY_PARTNER".to_string()),
        "stagger_break" => ids.push("ACH_POISE_BREAKER".to_string()),
        "seal_earned" => {
            ids.push("ACH_FIRST_SEAL".to_string());
            if let Some(biome) = payload.get("biome").and_then(|v| v.as_str()) {
                let suffix = biome.to_ascii_uppercase();
                ids.push(format!("ACH_SEAL_{}", suffix));
            }
        }
        _ => {}
    }
    ids
}

#[cfg(feature = "steam")]
pub struct SteamBridge {
    client: Option<steamworks::Client>,
}

#[cfg(feature = "steam")]
impl SteamBridge {
    pub fn init() -> Self {
        match steamworks::Client::init() {
            Ok((client, single)) => {
                // Pump Steamworks callbacks periodically on a lightweight background thread
                std::thread::spawn(move || loop {
                    single.run_callbacks();
                    std::thread::sleep(std::time::Duration::from_millis(120));
                });
                Self {
                    client: Some(client),
                }
            }
            Err(_) => Self { client: None },
        }
    }

    pub fn is_active(&self) -> bool {
        self.client.is_some()
    }

    pub fn user_name(&self) -> Option<String> {
        self.client.as_ref().map(|c| c.friends().name())
    }

    pub fn report_milestone(&self, milestone_type: &str, payload: &Value) {
        let Some(client) = &self.client else {
            return;
        };
        let stats = client.user_stats();
        let achievements = resolve_achievement_ids(milestone_type, payload);
        let mut unlocked_any = false;
        for ach_id in achievements {
            if stats.achievement(&ach_id).set().is_ok() {
                unlocked_any = true;
            }
        }
        if unlocked_any {
            let _ = stats.store_stats();
        }
    }
}

#[cfg(not(feature = "steam"))]
pub struct SteamBridge;

#[cfg(not(feature = "steam"))]
impl SteamBridge {
    pub fn init() -> Self {
        Self
    }

    pub fn is_active(&self) -> bool {
        false
    }

    pub fn user_name(&self) -> Option<String> {
        None
    }

    pub fn report_milestone(&self, _milestone_type: &str, _payload: &Value) {}
}
