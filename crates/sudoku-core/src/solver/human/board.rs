//! Internal logic board representation, unit geometry, and candidate bitmask helpers.

use crate::model::{CellIndex, Digit};

use super::SolvingTechnique;

#[derive(Debug, Clone, Copy)]
pub(super) enum UnitKind {
    Row(usize),
    Col(usize),
    Box(usize),
}

impl UnitKind {
    pub(super) fn label(self) -> String {
        match self {
            Self::Row(r) => format!("Row {}", r + 1),
            Self::Col(c) => format!("Column {}", c + 1),
            Self::Box(b) => format!("Box {}", b + 1),
        }
    }
}

pub(super) fn all_units() -> [(UnitKind, [usize; 9]); 27] {
    let mut units = [(UnitKind::Row(0), [0; 9]); 27];
    for (r, unit_slot) in units.iter_mut().enumerate().take(9) {
        let mut cells = [0; 9];
        for (c, slot) in cells.iter_mut().enumerate() {
            *slot = r * 9 + c;
        }
        *unit_slot = (UnitKind::Row(r), cells);
    }
    for (c, unit_slot) in units.iter_mut().skip(9).take(9).enumerate() {
        let mut cells = [0; 9];
        for (r, slot) in cells.iter_mut().enumerate() {
            *slot = r * 9 + c;
        }
        *unit_slot = (UnitKind::Col(c), cells);
    }
    for (b, unit_slot) in units.iter_mut().skip(18).take(9).enumerate() {
        let br = (b / 3) * 3;
        let bc = (b % 3) * 3;
        let mut cells = [0; 9];
        let mut k = 0;
        for dr in 0..3 {
            for dc in 0..3 {
                cells[k] = (br + dr) * 9 + (bc + dc);
                k += 1;
            }
        }
        *unit_slot = (UnitKind::Box(b), cells);
    }
    units
}

pub(super) const fn shares_peer(a: usize, b: usize) -> bool {
    if a == b {
        return false;
    }
    let (ar, ac) = (a / 9, a % 9);
    let (br, bc) = (b / 9, b % 9);
    ar == br || ac == bc || (ar / 3 == br / 3 && ac / 3 == bc / 3)
}

pub(super) fn mask_digits(mut mask: u16) -> Vec<u8> {
    let mut digits = Vec::new();
    while mask != 0 {
        #[allow(clippy::cast_possible_truncation)]
        digits.push((mask.trailing_zeros() as u8) + 1);
        mask &= mask - 1;
    }
    digits
}

pub(super) fn pairs_for_cells(
    cells: &[usize],
    candidates: &[u16; 81],
    filter_mask: u16,
) -> Vec<(usize, u8)> {
    let mut pairs = Vec::new();
    for &cell in cells {
        for digit in mask_digits(candidates[cell] & filter_mask) {
            pairs.push((cell, digit));
        }
    }
    pairs
}

#[derive(Debug, Clone)]
pub(super) struct EliminationSummary {
    pub(super) highlights: Vec<usize>,
    pub(super) focus_candidates: Vec<(usize, u8)>,
    pub(super) eliminate_candidates: Vec<(usize, u8)>,
}

#[derive(Debug, Clone)]
pub(super) struct PlacedStep {
    pub(super) cell: usize,
    pub(super) digit: u8,
    pub(super) technique: SolvingTechnique,
    pub(super) explanation: String,
    pub(super) highlights: Vec<usize>,
    pub(super) focus_candidates: Vec<(usize, u8)>,
}

#[derive(Debug, Clone)]
pub(super) enum StepOutcome {
    Placed(PlacedStep),
    Eliminated {
        technique: SolvingTechnique,
        highlights: Vec<usize>,
        focus_candidates: Vec<(usize, u8)>,
        eliminate_candidates: Vec<(usize, u8)>,
    },
}

#[derive(Debug, Clone)]
pub(super) struct LogicBoard {
    pub(super) values: [u8; 81],
    pub(super) candidates: [u16; 81],
}

impl LogicBoard {
    pub(super) const ALL_MASK: u16 = 0b1_1111_1111;

    pub(super) fn from_option_digits(grid: &[Option<Digit>]) -> Option<Self> {
        if grid.len() != CellIndex::BOARD_SIZE {
            return None;
        }
        let mut board = Self {
            values: [0; 81],
            candidates: [Self::ALL_MASK; 81],
        };
        for (idx, cell) in grid.iter().enumerate() {
            if let Some(d) = cell {
                if !board.assign(idx, d.get()) {
                    return None;
                }
            }
        }
        Some(board)
    }

    pub(super) fn is_solved(&self) -> bool {
        self.values.iter().all(|&v| v != 0)
    }

    pub(super) fn has_contradiction(&self) -> bool {
        (0..81).any(|i| self.values[i] == 0 && self.candidates[i] == 0)
    }

    pub(super) fn assign(&mut self, idx: usize, digit: u8) -> bool {
        let bit = 1_u16 << (digit - 1);
        if self.values[idx] == digit {
            return true;
        }
        if self.values[idx] != 0 || (self.candidates[idx] & bit) == 0 {
            return false;
        }
        self.values[idx] = digit;
        self.candidates[idx] = 0;
        let r = idx / 9;
        let c = idx % 9;
        let br = (r / 3) * 3;
        let bc = (c / 3) * 3;

        for cc in 0..9 {
            let p = r * 9 + cc;
            if p != idx {
                self.candidates[p] &= !bit;
            }
        }
        for rr in 0..9 {
            let p = rr * 9 + c;
            if p != idx {
                self.candidates[p] &= !bit;
            }
        }
        for dr in 0..3 {
            for dc in 0..3 {
                let p = (br + dr) * 9 + (bc + dc);
                if p != idx {
                    self.candidates[p] &= !bit;
                }
            }
        }
        !self.has_contradiction()
    }
}
