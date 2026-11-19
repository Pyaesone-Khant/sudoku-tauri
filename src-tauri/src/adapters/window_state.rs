//! Lightweight atomic persistence for macOS window position and size.

use std::fs::{self, File};
use std::io::Write;
use std::path::Path;

use serde::{Deserialize, Serialize};

/// Persisted logical/physical window geometry.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct WindowBounds {
    /// Outer X coordinate.
    pub x: i32,
    /// Outer Y coordinate.
    pub y: i32,
    /// Inner width in physical pixels.
    pub width: u32,
    /// Inner height in physical pixels.
    pub height: u32,
}

/// Bounding rectangle of an available display monitor.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct MonitorRect {
    /// Monitor top-left X coordinate.
    pub x: i32,
    /// Monitor top-left Y coordinate.
    pub y: i32,
    /// Monitor width in physical pixels.
    pub width: u32,
    /// Monitor height in physical pixels.
    pub height: u32,
}

/// Validates minimum window size and checks that at least 80×80 px overlaps a connected monitor.
pub fn is_visible_on_monitors(bounds: WindowBounds, monitors: &[MonitorRect]) -> bool {
    if bounds.width < 680 || bounds.height < 580 || monitors.is_empty() {
        return false;
    }

    let w_right = i64::from(bounds.x) + i64::from(bounds.width);
    let w_bottom = i64::from(bounds.y) + i64::from(bounds.height);

    monitors.iter().any(|m| {
        let m_right = i64::from(m.x) + i64::from(m.width);
        let m_bottom = i64::from(m.y) + i64::from(m.height);
        let overlap_w = w_right.min(m_right) - i64::from(bounds.x).max(i64::from(m.x));
        let overlap_h = w_bottom.min(m_bottom) - i64::from(bounds.y).max(i64::from(m.y));
        overlap_w >= 80 && overlap_h >= 80
    })
}

/// Loads saved `WindowBounds` from `path`, returning `None` if missing or invalid.
pub fn load_window_bounds(path: &Path) -> Option<WindowBounds> {
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str(&raw).ok()
}

/// Atomically writes `WindowBounds` to `path`.
pub fn save_window_bounds(path: &Path, bounds: WindowBounds) -> Result<(), std::io::Error> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let payload = serde_json::to_vec(&bounds)
        .map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidData, e))?;
    let tmp = path.with_extension("json.tmp");
    let mut file = File::create(&tmp)?;
    file.write_all(&payload)?;
    file.sync_all()?;
    fs::rename(&tmp, path)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_offscreen_or_undersized_window_bounds() {
        let monitors = [MonitorRect {
            x: 0,
            y: 0,
            width: 1920,
            height: 1080,
        }];

        let valid = WindowBounds {
            x: 100,
            y: 100,
            width: 820,
            height: 700,
        };
        assert!(is_visible_on_monitors(valid, &monitors));

        let offscreen = WindowBounds {
            x: 2500,
            y: 200,
            width: 820,
            height: 700,
        };
        assert!(!is_visible_on_monitors(offscreen, &monitors));

        let too_small = WindowBounds {
            x: 100,
            y: 100,
            width: 400,
            height: 400,
        };
        assert!(!is_visible_on_monitors(too_small, &monitors));
    }

    #[test]
    fn window_bounds_roundtrip_atomically() {
        let dir = std::env::temp_dir().join(format!("sudoku-win-test-{}", std::process::id()));
        let path = dir.join("window.json");
        let bounds = WindowBounds {
            x: 120,
            y: 80,
            width: 900,
            height: 720,
        };
        save_window_bounds(&path, bounds).expect("save bounds");
        assert_eq!(load_window_bounds(&path), Some(bounds));
        let _ = fs::remove_dir_all(&dir);
    }
}
