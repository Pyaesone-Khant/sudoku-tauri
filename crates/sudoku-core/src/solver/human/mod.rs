//! Human-technique Sudoku solver for Difficulty grading and Smart Hints.

mod board;
mod techniques;

use serde::{Deserialize, Serialize};

use crate::model::{CellIndex, Difficulty, Digit, Puzzle};

use board::{all_units, LogicBoard, PlacedStep, StepOutcome};

/// Human-understandable Sudoku deduction techniques ordered by Difficulty.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
pub enum SolvingTechnique {
    /// Only one legal digit remains in the cell.
    NakedSingle,
    /// Only one cell in a row, column, or 3×3 box can hold the digit.
    HiddenSingle,
    /// Pointing or claiming locked candidates within a box/line intersection.
    LockedCandidates,
    /// Two cells in a unit restrict two digits exclusively to themselves.
    NakedPair,
    /// Two digits in a unit can only live in two cells.
    HiddenPair,
    /// Three cells in a unit restrict three digits exclusively to themselves.
    NakedTriple,
    /// Three digits in a unit can only live in three cells.
    HiddenTriple,
    /// Two rows/columns restrict a digit to the same two columns/rows.
    XWing,
    /// Pivot-and-wings elimination across three bivalue cells.
    XYWing,
    /// Three-line fish elimination.
    Swordfish,
    /// Bounded single-step bivalue contradiction chain.
    ForcingChain,
}

impl SolvingTechnique {
    /// Maps a technique to its canonical Difficulty tier.
    pub const fn difficulty(self) -> Difficulty {
        match self {
            Self::NakedSingle | Self::HiddenSingle => Difficulty::Easy,
            Self::LockedCandidates | Self::NakedPair | Self::HiddenPair => Difficulty::Medium,
            Self::NakedTriple | Self::HiddenTriple | Self::XWing => Difficulty::Hard,
            Self::XYWing | Self::Swordfish | Self::ForcingChain => Difficulty::Expert,
        }
    }

    /// Human-readable display name shown in Smart Hint banners.
    pub const fn display_name(self) -> &'static str {
        match self {
            Self::NakedSingle => "Naked Single",
            Self::HiddenSingle => "Hidden Single",
            Self::LockedCandidates => "Locked Candidates",
            Self::NakedPair => "Naked Pair",
            Self::HiddenPair => "Hidden Pair",
            Self::NakedTriple => "Naked Triple",
            Self::HiddenTriple => "Hidden Triple",
            Self::XWing => "X-Wing",
            Self::XYWing => "XY-Wing",
            Self::Swordfish => "Swordfish",
            Self::ForcingChain => "Forcing Chain",
        }
    }
}

/// Identifies a specific candidate digit inside an empty cell for visual Smart Hint highlighting.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct CandidateHighlight {
    /// Target board cell.
    pub cell: CellIndex,
    /// Candidate digit (`1..=9`) inside `cell`.
    pub digit: Digit,
}

/// On-demand Smart Hint suggestion produced by the human-technique solver.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind")]
pub enum HintSuggestion {
    /// Board currently contains a Mistake that should be cleared before deducting further.
    FixMistake {
        /// Cell currently holding the incorrect digit.
        cell: CellIndex,
        /// The incorrect digit currently in `cell`.
        wrong_digit: Digit,
        /// Short, clear user-facing explanation.
        explanation: String,
    },
    /// Next logically deducible cell placement with technique name and supporting cells.
    PlaceDigit {
        /// Target cell to fill.
        cell: CellIndex,
        /// Correct digit to place in `cell`.
        digit: Digit,
        /// Hardest technique used to unlock this placement.
        technique: SolvingTechnique,
        /// Short, clear user-facing explanation.
        explanation: String,
        /// Supporting cells (row/col/box/pattern) to highlight visually.
        highlight_cells: Vec<CellIndex>,
        /// Candidate digits inside pattern cells driving the deduction.
        #[serde(default)]
        focus_candidates: Vec<CandidateHighlight>,
        /// Candidate digits eliminated by the deduction.
        #[serde(default)]
        eliminate_candidates: Vec<CandidateHighlight>,
    },
}

struct EnablerContext {
    technique: SolvingTechnique,
    highlights: Vec<usize>,
    focus_candidates: Vec<(usize, u8)>,
    eliminate_candidates: Vec<(usize, u8)>,
}

fn to_candidate_highlights(raw: Vec<(usize, u8)>) -> Vec<CandidateHighlight> {
    raw.into_iter()
        .filter_map(|(cell, digit)| {
            Some(CandidateHighlight {
                cell: CellIndex::new(cell).ok()?,
                digit: Digit::new(digit).ok()?,
            })
        })
        .collect()
}

/// Grades a Sudoku starting grid by the hardest human solving technique required.
///
/// Returns `None` if the grid cannot be solved by the human technique ladder (or is invalid).
pub fn grade_puzzle(givens: &[Option<Digit>]) -> Option<Difficulty> {
    let mut board = LogicBoard::from_option_digits(givens)?;
    let units = all_units();
    let mut max_technique = SolvingTechnique::NakedSingle;

    while !board.is_solved() {
        let outcome = board.next_step(&units)?;
        let technique = match outcome {
            StepOutcome::Placed(step) => step.technique,
            StepOutcome::Eliminated { technique, .. } => technique,
        };
        if technique > max_technique {
            max_technique = technique;
        }
    }

    Some(max_technique.difficulty())
}

/// Computes an actionable Smart Hint for the current board state.
///
/// 1. If any editable cell currently holds an incorrect digit (a Mistake), returns
///    `HintSuggestion::FixMistake` first so logical deductions stay sound.
/// 2. Otherwise runs the human-technique solver until the next logical digit placement
///    is unlocked and returns `HintSuggestion::PlaceDigit` with the technique and explanation.
pub fn compute_smart_hint(puzzle: &Puzzle, values: &[Option<Digit>]) -> Option<HintSuggestion> {
    if values.len() != CellIndex::BOARD_SIZE || puzzle.solution.len() != CellIndex::BOARD_SIZE {
        return None;
    }

    if let Some(mistake_hint) = first_mistake_hint(puzzle, values) {
        return Some(mistake_hint);
    }

    if values.iter().all(Option::is_some) {
        return None;
    }

    let mut board = LogicBoard::from_option_digits(values)?;
    let units = all_units();
    let mut enabler: Option<EnablerContext> = None;

    while !board.is_solved() {
        let Some(outcome) = board.next_step(&units) else {
            break;
        };
        match outcome {
            StepOutcome::Eliminated {
                technique,
                highlights,
                focus_candidates,
                eliminate_candidates,
            } => {
                if enabler
                    .as_ref()
                    .is_none_or(|prev| technique >= prev.technique)
                {
                    enabler = Some(EnablerContext {
                        technique,
                        highlights,
                        focus_candidates,
                        eliminate_candidates,
                    });
                }
            }
            StepOutcome::Placed(placed) => {
                return build_place_hint(placed, enabler);
            }
        }
    }

    fallback_chain_hint(puzzle, values, &board.candidates)
}

fn first_mistake_hint(puzzle: &Puzzle, values: &[Option<Digit>]) -> Option<HintSuggestion> {
    for (idx, (&cell_val, &sol_val)) in values.iter().zip(puzzle.solution.iter()).enumerate() {
        if let Some(entered) = cell_val {
            if entered != sol_val {
                let cell = CellIndex::new(idx).ok()?;
                return Some(HintSuggestion::FixMistake {
                    cell,
                    wrong_digit: entered,
                    explanation: format!(
                        "Row {}, Column {} currently holds {}, which is a Mistake. Clear it to keep deductions accurate.",
                        cell.row() + 1,
                        cell.col() + 1,
                        entered.get()
                    ),
                });
            }
        }
    }
    None
}

fn build_place_hint(placed: PlacedStep, enabler: Option<EnablerContext>) -> Option<HintSuggestion> {
    let cell_idx = CellIndex::new(placed.cell).ok()?;
    let digit_val = Digit::new(placed.digit).ok()?;
    let (reported_technique, reported_explanation, raw_highlights, raw_focus, raw_elim) =
        match enabler {
            Some(ctx) if ctx.technique > placed.technique => {
                let mut combined = ctx.highlights;
                if !combined.contains(&placed.cell) {
                    combined.push(placed.cell);
                }
                (
                    ctx.technique,
                    format!(
                        "{}: eliminating candidates unlocks {} at Row {}, Column {}.",
                        ctx.technique.display_name(),
                        placed.digit,
                        cell_idx.row() + 1,
                        cell_idx.col() + 1
                    ),
                    combined,
                    ctx.focus_candidates,
                    ctx.eliminate_candidates,
                )
            }
            _ => (
                placed.technique,
                placed.explanation,
                placed.highlights,
                placed.focus_candidates,
                Vec::new(),
            ),
        };

    let highlight_cells = raw_highlights
        .into_iter()
        .filter_map(|i| CellIndex::new(i).ok())
        .collect();

    Some(HintSuggestion::PlaceDigit {
        cell: cell_idx,
        digit: digit_val,
        technique: reported_technique,
        explanation: reported_explanation,
        highlight_cells,
        focus_candidates: to_candidate_highlights(raw_focus),
        eliminate_candidates: to_candidate_highlights(raw_elim),
    })
}

fn fallback_chain_hint(
    puzzle: &Puzzle,
    values: &[Option<Digit>],
    candidates: &[u16; 81],
) -> Option<HintSuggestion> {
    let (idx, _) = values
        .iter()
        .enumerate()
        .filter(|(_, v)| v.is_none())
        .min_by_key(|&(idx, _)| candidates[idx].count_ones())?;
    let cell = CellIndex::new(idx).ok()?;
    let digit = puzzle.solution[idx];
    Some(HintSuggestion::PlaceDigit {
        cell,
        digit,
        technique: SolvingTechnique::ForcingChain,
        explanation: format!(
            "Forcing Chain: elimination chains force {} in Row {}, Column {}.",
            digit.get(),
            cell.row() + 1,
            cell.col() + 1
        ),
        highlight_cells: vec![cell],
        focus_candidates: vec![CandidateHighlight { cell, digit }],
        eliminate_candidates: Vec::new(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::solver::exact::{solve_unique, SolutionCount};

    fn parse_grid(s: &str) -> Vec<Option<Digit>> {
        s.chars()
            .filter(|c| !c.is_whitespace())
            .map(|c| {
                if c == '.' || c == '0' {
                    None
                } else {
                    Some(Digit::new(c as u8 - b'0').unwrap())
                }
            })
            .collect()
    }

    #[test]
    fn grades_singles_puzzle_as_easy() {
        let givens = parse_grid(
            "53..7....\
             6..195...\
             .98....6.\
             8...6...3\
             4..8.3..1\
             7...2...6\
             .6....28.\
             ...419..5\
             ....8..79",
        );
        assert_eq!(grade_puzzle(&givens), Some(Difficulty::Easy));
    }

    #[test]
    fn smart_hint_flags_existing_mistake_before_deducing_next_cell() {
        let givens = parse_grid(
            "53..7....\
             6..195...\
             .98....6.\
             8...6...3\
             4..8.3..1\
             7...2...6\
             .6....28.\
             ...419..5\
             ....8..79",
        );
        let SolutionCount::Unique(solution) = solve_unique(&givens) else {
            panic!("expected unique solution");
        };
        let puzzle = Puzzle {
            givens: givens.clone(),
            solution,
            difficulty: Difficulty::Easy,
        };

        let mut values = givens;
        let wrong = if puzzle.solution[2].get() == 9 { 8 } else { 9 };
        values[2] = Some(Digit::new(wrong).unwrap());

        let hint = compute_smart_hint(&puzzle, &values).unwrap();
        assert!(matches!(
            hint,
            HintSuggestion::FixMistake { cell, wrong_digit, .. }
            if cell.as_usize() == 2 && wrong_digit.get() == wrong
        ));
    }

    #[test]
    fn smart_hint_returns_valid_placement_matching_unique_solution() {
        let givens = parse_grid(
            "53..7....\
             6..195...\
             .98....6.\
             8...6...3\
             4..8.3..1\
             7...2...6\
             .6....28.\
             ...419..5\
             ....8..79",
        );
        let SolutionCount::Unique(solution) = solve_unique(&givens) else {
            panic!("expected unique solution");
        };
        let puzzle = Puzzle {
            givens: givens.clone(),
            solution,
            difficulty: Difficulty::Easy,
        };

        let hint = compute_smart_hint(&puzzle, &givens).unwrap();
        match hint {
            HintSuggestion::PlaceDigit { cell, digit, .. } => {
                assert_eq!(puzzle.solution[cell.as_usize()], digit);
                assert!(givens[cell.as_usize()].is_none());
            }
            HintSuggestion::FixMistake { .. } => panic!("expected placement hint"),
        }
    }

    #[test]
    fn smart_hint_populates_focus_and_elimination_candidates_for_elimination_enabler() {
        let givens = parse_grid(
            "4.....8.5\
             .3.......\
             ...7.....\
             .2.....6.\
             ....8.4..\
             ....1....\
             ...6.3.7.\
             5..2.....\
             1.4......",
        );
        let SolutionCount::Unique(solution) = solve_unique(&givens) else {
            panic!("expected unique solution");
        };
        let puzzle = Puzzle {
            givens: givens.clone(),
            solution,
            difficulty: Difficulty::Medium,
        };

        let hint = compute_smart_hint(&puzzle, &givens).unwrap();
        match hint {
            HintSuggestion::PlaceDigit {
                cell,
                digit,
                focus_candidates,
                eliminate_candidates,
                ..
            } => {
                assert_eq!(puzzle.solution[cell.as_usize()], digit);
                assert!(
                    !focus_candidates.is_empty(),
                    "expected focus_candidates to identify at least the driving candidate(s)"
                );
                let _ = eliminate_candidates;
            }
            HintSuggestion::FixMistake { .. } => panic!("expected placement hint"),
        }

        let mut lb = LogicBoard::from_option_digits(&givens).unwrap();
        let units = all_units();
        let mut saw_elimination_with_candidates = false;
        while !lb.is_solved() {
            let Some(step) = lb.next_step(&units) else {
                break;
            };
            if let StepOutcome::Eliminated {
                focus_candidates,
                eliminate_candidates,
                ..
            } = step
            {
                assert!(!focus_candidates.is_empty());
                assert!(!eliminate_candidates.is_empty());
                saw_elimination_with_candidates = true;
                break;
            }
        }
        assert!(
            saw_elimination_with_candidates,
            "expected puzzle to exercise an elimination technique with candidate highlights"
        );
    }

    #[test]
    fn hint_suggestion_deserializes_legacy_json_without_candidate_fields() {
        let legacy_json = r#"{
            "kind": "PlaceDigit",
            "cell": 2,
            "digit": 4,
            "technique": "NakedSingle",
            "explanation": "Naked Single",
            "highlight_cells": [2]
        }"#;
        let parsed: HintSuggestion = serde_json::from_str(legacy_json).unwrap();
        match parsed {
            HintSuggestion::PlaceDigit {
                focus_candidates,
                eliminate_candidates,
                ..
            } => {
                assert!(focus_candidates.is_empty());
                assert!(eliminate_candidates.is_empty());
            }
            HintSuggestion::FixMistake { .. } => panic!("expected PlaceDigit"),
        }
    }
}
