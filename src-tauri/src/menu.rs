//! Native macOS application menu bar delegating actions to the frontend shell.

use tauri::menu::{Menu, MenuBuilder, MenuItemBuilder, PredefinedMenuItem, SubmenuBuilder};
use tauri::{AppHandle, Runtime};

/// Builds the native macOS menu bar with standard Edit support (for clipboard paste in dialogs)
/// and Sudoku game/navigation accelerators.
pub fn build_app_menu<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let app_submenu = SubmenuBuilder::new(app, "Sudoku")
        .about(None)
        .separator()
        .hide()
        .hide_others()
        .show_all()
        .separator()
        .quit()
        .build()?;

    let new_game = MenuItemBuilder::with_id("menu_new_game", "New Standard Game…")
        .accelerator("CmdOrCtrl+N")
        .build(app)?;
    let import_puzzle = MenuItemBuilder::with_id("menu_import_puzzle", "Import Puzzle…")
        .accelerator("CmdOrCtrl+I")
        .build(app)?;
    let restart_puzzle =
        MenuItemBuilder::with_id("menu_restart_puzzle", "Restart Puzzle").build(app)?;
    let open_daily = MenuItemBuilder::with_id("menu_open_today_daily", "Today's Daily Challenge")
        .accelerator("CmdOrCtrl+D")
        .build(app)?;
    let toggle_pause =
        MenuItemBuilder::with_id("menu_toggle_pause", "Pause / Resume").build(app)?;

    let game_submenu = SubmenuBuilder::new(app, "Game")
        .item(&new_game)
        .item(&import_puzzle)
        .item(&restart_puzzle)
        .separator()
        .item(&open_daily)
        .item(&toggle_pause)
        .build()?;

    let edit_submenu = SubmenuBuilder::new(app, "Edit")
        .cut()
        .copy()
        .paste()
        .select_all()
        .build()?;

    let undo_item = MenuItemBuilder::with_id("menu_undo", "Undo Move").build(app)?;
    let redo_item = MenuItemBuilder::with_id("menu_redo", "Redo Move").build(app)?;
    let hint_item = MenuItemBuilder::with_id("menu_hint", "Smart Hint").build(app)?;
    let notes_item =
        MenuItemBuilder::with_id("menu_toggle_notes", "Toggle Notes Mode").build(app)?;
    let auto_notes_item =
        MenuItemBuilder::with_id("menu_auto_fill_notes", "Auto-Fill Notes").build(app)?;

    let move_submenu = SubmenuBuilder::new(app, "Move")
        .item(&undo_item)
        .item(&redo_item)
        .separator()
        .item(&hint_item)
        .item(&notes_item)
        .item(&auto_notes_item)
        .build()?;

    let tab_play = MenuItemBuilder::with_id("menu_tab_play", "Play")
        .accelerator("CmdOrCtrl+1")
        .build(app)?;
    let tab_daily = MenuItemBuilder::with_id("menu_tab_daily", "Daily Challenge")
        .accelerator("CmdOrCtrl+2")
        .build(app)?;
    let tab_stats = MenuItemBuilder::with_id("menu_tab_stats", "Stats")
        .accelerator("CmdOrCtrl+3")
        .build(app)?;
    let shortcuts = MenuItemBuilder::with_id("menu_show_shortcuts", "Keyboard Shortcuts")
        .accelerator("CmdOrCtrl+/")
        .build(app)?;

    let view_submenu = SubmenuBuilder::new(app, "View")
        .item(&tab_play)
        .item(&tab_daily)
        .item(&tab_stats)
        .separator()
        .item(&shortcuts)
        .build()?;

    let window_submenu = SubmenuBuilder::new(app, "Window")
        .item(&PredefinedMenuItem::minimize(app, None)?)
        .item(&PredefinedMenuItem::maximize(app, None)?)
        .separator()
        .item(&PredefinedMenuItem::close_window(app, None)?)
        .build()?;

    MenuBuilder::new(app)
        .item(&app_submenu)
        .item(&game_submenu)
        .item(&edit_submenu)
        .item(&move_submenu)
        .item(&view_submenu)
        .item(&window_submenu)
        .build()
}
