//! Tauri v2 desktop host for the offline macOS Sudoku application.

#![cfg_attr(not(test), deny(clippy::unwrap_used))]

pub mod adapters;
pub mod commands;
pub mod menu;

use std::path::PathBuf;

use sudoku_core::SudokuApp;
use tauri::{Emitter, Manager, PhysicalPosition, PhysicalSize, Position, Size, WindowEvent};

use adapters::{
    is_visible_on_monitors, load_window_bounds, save_window_bounds, AtomicJsonRepository,
    BackgroundPuzzleCache, MonitorRect, SystemClock, WindowBounds,
};
use commands::AppHost;

struct WindowStatePath(PathBuf);

fn capture_and_save_bounds(window: &tauri::Window) {
    let Some(state_path) = window.try_state::<WindowStatePath>() else {
        return;
    };
    let (Ok(pos), Ok(size)) = (window.outer_position(), window.inner_size()) else {
        return;
    };
    let bounds = WindowBounds {
        x: pos.x,
        y: pos.y,
        width: size.width,
        height: size.height,
    };
    if bounds.width >= 680 && bounds.height >= 580 {
        let _ = save_window_bounds(&state_path.0, bounds);
    }
}

fn restore_window_bounds(window: &tauri::WebviewWindow, path: &std::path::Path) {
    let Some(bounds) = load_window_bounds(path) else {
        return;
    };
    let Ok(monitors) = window.available_monitors() else {
        return;
    };
    let rects: Vec<MonitorRect> = monitors
        .into_iter()
        .map(|m| {
            let p = m.position();
            let s = m.size();
            MonitorRect {
                x: p.x,
                y: p.y,
                width: s.width,
                height: s.height,
            }
        })
        .collect();

    if is_visible_on_monitors(bounds, &rects) {
        let _ = window.set_size(Size::Physical(PhysicalSize::new(
            bounds.width,
            bounds.height,
        )));
        let _ = window.set_position(Position::Physical(PhysicalPosition::new(
            bounds.x, bounds.y,
        )));
    }
}

/// Starts the Tauri v2 desktop application.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let result = tauri::Builder::default()
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            let repo = AtomicJsonRepository::new(data_dir.join("state.json"));
            let cache = BackgroundPuzzleCache::new();
            cache.warm_all();

            let domain_app = SudokuApp::load_with_puzzle_source(repo, SystemClock, cache)?;
            app.manage(AppHost::new(domain_app));

            let window_path = data_dir.join("window.json");
            if let Some(main_win) = app.get_webview_window("main") {
                restore_window_bounds(&main_win, &window_path);
            }
            app.manage(WindowStatePath(window_path));

            let app_menu = menu::build_app_menu(app.handle())?;
            app.set_menu(app_menu)?;

            Ok(())
        })
        .on_menu_event(|app, event| {
            let id = event.id().as_ref();
            if id.starts_with("menu_") {
                let _ = app.emit("menu-action", id);
            }
        })
        .on_window_event(|window, event| match event {
            WindowEvent::Focused(false) => {
                let snapshot = {
                    let host = window.state::<AppHost>();
                    let locked = host.app.lock();
                    locked.ok().and_then(|mut guard| guard.pause_game().ok())
                };
                if let Some(snapshot) = snapshot {
                    let _ = window.emit("game-auto-paused", snapshot);
                }
            }
            WindowEvent::CloseRequested { .. }
            | WindowEvent::Moved(_)
            | WindowEvent::Resized(_) => {
                capture_and_save_bounds(window);
            }
            _ => {}
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_app_state,
            commands::start_standard_game,
            commands::import_puzzle,
            commands::restart_game,
            commands::open_daily_challenge,
            commands::switch_active_slot,
            commands::place_digit,
            commands::toggle_note,
            commands::auto_fill_notes,
            commands::toggle_notes_batch,
            commands::erase_cell,
            commands::undo,
            commands::redo,
            commands::request_hint,
            commands::apply_hint,
            commands::dismiss_hint,
            commands::pause_game,
            commands::resume_game,
            commands::sync_solve_time,
            commands::get_daily_calendar,
            commands::get_stats,
        ])
        .run(tauri::generate_context!());

    if let Err(err) = result {
        eprintln!("fatal error while running Sudoku: {err}");
        std::process::exit(1);
    }
}
