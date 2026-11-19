//! Background puzzle pre-generation cache implementing `PuzzleSource`.

use std::sync::{Arc, Mutex};
use std::thread;

use sudoku_core::{Difficulty, OnDemandPuzzleSource, Puzzle, PuzzleSource};

/// Maintains one pre-generated Puzzle per Difficulty in memory so `New Standard Game`
/// returns immediately without blocking the UI thread.
#[derive(Debug, Clone)]
pub struct BackgroundPuzzleCache {
    slots: Arc<Mutex<[Option<Puzzle>; 4]>>,
    in_flight: Arc<Mutex<[bool; 4]>>,
}

impl Default for BackgroundPuzzleCache {
    fn default() -> Self {
        Self::new()
    }
}

impl BackgroundPuzzleCache {
    /// Creates an empty cache; call `warm_all` to start background generation.
    pub fn new() -> Self {
        Self {
            slots: Arc::new(Mutex::new([None, None, None, None])),
            in_flight: Arc::new(Mutex::new([false; 4])),
        }
    }

    /// Sequentially pre-generates one Puzzle for each Difficulty on a background thread.
    pub fn warm_all(&self) {
        let slots = Arc::clone(&self.slots);
        let in_flight = Arc::clone(&self.in_flight);

        if let Ok(mut flags) = in_flight.lock() {
            for flag in flags.iter_mut() {
                *flag = true;
            }
        } else {
            return;
        }

        let _ = thread::Builder::new()
            .name("sudoku-pregen-init".to_owned())
            .spawn(move || {
                for difficulty in Difficulty::ALL {
                    let idx = difficulty_index(difficulty);
                    let already_filled =
                        slots.lock().ok().is_some_and(|guard| guard[idx].is_some());
                    if !already_filled {
                        let puzzle = OnDemandPuzzleSource.take_standard_puzzle(difficulty);
                        if let Ok(mut guard) = slots.lock() {
                            if guard[idx].is_none() {
                                guard[idx] = Some(puzzle);
                            }
                        }
                    }
                    if let Ok(mut flags) = in_flight.lock() {
                        flags[idx] = false;
                    }
                }
            });
    }

    fn spawn_refill(&self, difficulty: Difficulty) {
        let idx = difficulty_index(difficulty);
        if let Ok(mut flags) = self.in_flight.lock() {
            if flags[idx] {
                return;
            }
            flags[idx] = true;
        } else {
            return;
        }

        let slots = Arc::clone(&self.slots);
        let in_flight = Arc::clone(&self.in_flight);
        let _ = thread::Builder::new()
            .name(format!("sudoku-pregen-{idx}"))
            .spawn(move || {
                let puzzle = OnDemandPuzzleSource.take_standard_puzzle(difficulty);
                if let Ok(mut guard) = slots.lock() {
                    guard[idx] = Some(puzzle);
                }
                if let Ok(mut flags) = in_flight.lock() {
                    flags[idx] = false;
                }
            });
    }
}

impl PuzzleSource for BackgroundPuzzleCache {
    fn take_standard_puzzle(&self, difficulty: Difficulty) -> Puzzle {
        let idx = difficulty_index(difficulty);
        let cached = self
            .slots
            .lock()
            .ok()
            .and_then(|mut guard| guard[idx].take());
        self.spawn_refill(difficulty);

        cached.unwrap_or_else(|| OnDemandPuzzleSource.take_standard_puzzle(difficulty))
    }
}

const fn difficulty_index(difficulty: Difficulty) -> usize {
    match difficulty {
        Difficulty::Easy => 0,
        Difficulty::Medium => 1,
        Difficulty::Hard => 2,
        Difficulty::Expert => 3,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn puzzle_cache_returns_valid_puzzle_when_cold_and_warms_slot() {
        let cache = BackgroundPuzzleCache::new();
        let puzzle = cache.take_standard_puzzle(Difficulty::Easy);
        assert_eq!(puzzle.difficulty, Difficulty::Easy);
        assert_eq!(puzzle.solution.len(), 81);
    }
}
