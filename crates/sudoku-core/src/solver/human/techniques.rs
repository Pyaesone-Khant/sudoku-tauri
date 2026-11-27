//! Ordered human Sudoku deduction techniques (Singles through Forcing Chains).

use super::board::{
    mask_digits, pairs_for_cells, shares_peer, EliminationSummary, LogicBoard, PlacedStep,
    StepOutcome, UnitKind,
};
use super::SolvingTechnique;

impl LogicBoard {
    pub(super) fn next_step(
        &mut self,
        units: &[(UnitKind, [usize; 9]); 27],
    ) -> Option<StepOutcome> {
        if let Some(step) = self.find_naked_single() {
            return Some(step);
        }
        if let Some(step) = self.find_hidden_single(units) {
            return Some(step);
        }
        if let Some(step) = self.apply_locked_candidates(units) {
            return Some(step);
        }
        if let Some(step) = self.apply_naked_subset(units, 2, SolvingTechnique::NakedPair) {
            return Some(step);
        }
        if let Some(step) = self.apply_hidden_subset(units, 2, SolvingTechnique::HiddenPair) {
            return Some(step);
        }
        if let Some(step) = self.apply_naked_subset(units, 3, SolvingTechnique::NakedTriple) {
            return Some(step);
        }
        if let Some(step) = self.apply_hidden_subset(units, 3, SolvingTechnique::HiddenTriple) {
            return Some(step);
        }
        if let Some(step) = self.apply_x_wing() {
            return Some(step);
        }
        if let Some(step) = self.apply_xy_wing() {
            return Some(step);
        }
        if let Some(step) = self.apply_swordfish() {
            return Some(step);
        }
        self.apply_forcing_chain(units)
    }

    fn find_naked_single(&mut self) -> Option<StepOutcome> {
        for idx in 0..81 {
            if self.values[idx] == 0 && self.candidates[idx].is_power_of_two() {
                #[allow(clippy::cast_possible_truncation)]
                let digit = (self.candidates[idx].trailing_zeros() as u8) + 1;
                if self.assign(idx, digit) {
                    let row = idx / 9 + 1;
                    let col = idx % 9 + 1;
                    return Some(StepOutcome::Placed(PlacedStep {
                        cell: idx,
                        digit,
                        technique: SolvingTechnique::NakedSingle,
                        explanation: format!(
                            "Naked Single: {digit} is the only valid digit left for Row {row}, Column {col}."
                        ),
                        highlights: vec![idx],
                        focus_candidates: vec![(idx, digit)],
                    }));
                }
            }
        }
        None
    }

    fn find_hidden_single(&mut self, units: &[(UnitKind, [usize; 9]); 27]) -> Option<StepOutcome> {
        for &(kind, cells) in units {
            for digit in 1..=9_u8 {
                let bit = 1_u16 << (digit - 1);
                let mut found: Option<usize> = None;
                let mut count = 0;
                for &idx in &cells {
                    if self.values[idx] == digit {
                        count = 2;
                        break;
                    }
                    if self.values[idx] == 0 && (self.candidates[idx] & bit) != 0 {
                        found = Some(idx);
                        count += 1;
                        if count > 1 {
                            break;
                        }
                    }
                }
                if count == 1 {
                    if let Some(idx) = found {
                        if self.assign(idx, digit) {
                            let row = idx / 9 + 1;
                            let col = idx % 9 + 1;
                            return Some(StepOutcome::Placed(PlacedStep {
                                cell: idx,
                                digit,
                                technique: SolvingTechnique::HiddenSingle,
                                explanation: format!(
                                    "Hidden Single: in {}, {digit} can only go in Row {row}, Column {col}.",
                                    kind.label()
                                ),
                                highlights: cells.to_vec(),
                                focus_candidates: vec![(idx, digit)],
                            }));
                        }
                    }
                }
            }
        }
        None
    }

    fn apply_locked_candidates(
        &mut self,
        units: &[(UnitKind, [usize; 9]); 27],
    ) -> Option<StepOutcome> {
        self.apply_locked_pointing(units)
            .or_else(|| self.apply_locked_claiming(units))
    }

    fn eliminate_locked_digit(
        &mut self,
        target_cells: impl Iterator<Item = usize>,
        keep_cells: &[usize],
        digit: u8,
        bit: u16,
    ) -> Option<StepOutcome> {
        let mut eliminated = Vec::new();
        for idx in target_cells {
            if !keep_cells.contains(&idx)
                && self.values[idx] == 0
                && (self.candidates[idx] & bit) != 0
            {
                self.candidates[idx] &= !bit;
                eliminated.push((idx, digit));
            }
        }
        if eliminated.is_empty() {
            return None;
        }
        let highlights = keep_cells.to_vec();
        let focus_candidates = highlights.iter().map(|&idx| (idx, digit)).collect();
        Some(StepOutcome::Eliminated {
            technique: SolvingTechnique::LockedCandidates,
            highlights,
            focus_candidates,
            eliminate_candidates: eliminated,
        })
    }

    fn apply_locked_pointing(
        &mut self,
        units: &[(UnitKind, [usize; 9]); 27],
    ) -> Option<StepOutcome> {
        for &(kind, box_cells) in &units[18..27] {
            let UnitKind::Box(_) = kind else {
                continue;
            };
            for digit in 1..=9_u8 {
                let bit = 1_u16 << (digit - 1);
                let mut rows_mask = 0_u16;
                let mut cols_mask = 0_u16;
                let mut box_hits = Vec::new();
                for &idx in &box_cells {
                    if self.values[idx] == 0 && (self.candidates[idx] & bit) != 0 {
                        rows_mask |= 1 << (idx / 9);
                        cols_mask |= 1 << (idx % 9);
                        box_hits.push(idx);
                    }
                }
                if box_hits.len() < 2 {
                    continue;
                }
                if rows_mask.is_power_of_two() {
                    let row = rows_mask.trailing_zeros() as usize;
                    if let Some(step) = self.eliminate_locked_digit(
                        (0..9).map(|c| row * 9 + c),
                        &box_hits,
                        digit,
                        bit,
                    ) {
                        return Some(step);
                    }
                }
                if cols_mask.is_power_of_two() {
                    let col = cols_mask.trailing_zeros() as usize;
                    if let Some(step) = self.eliminate_locked_digit(
                        (0..9).map(|r| r * 9 + col),
                        &box_hits,
                        digit,
                        bit,
                    ) {
                        return Some(step);
                    }
                }
            }
        }
        None
    }

    fn apply_locked_claiming(
        &mut self,
        units: &[(UnitKind, [usize; 9]); 27],
    ) -> Option<StepOutcome> {
        for &(_, line_cells) in &units[0..18] {
            for digit in 1..=9_u8 {
                let bit = 1_u16 << (digit - 1);
                let mut boxes_mask = 0_u16;
                let mut line_hits = Vec::new();
                for &idx in &line_cells {
                    if self.values[idx] == 0 && (self.candidates[idx] & bit) != 0 {
                        let b = ((idx / 9) / 3) * 3 + ((idx % 9) / 3);
                        boxes_mask |= 1 << b;
                        line_hits.push(idx);
                    }
                }
                if line_hits.len() >= 2 && boxes_mask.is_power_of_two() {
                    let box_id = boxes_mask.trailing_zeros() as usize;
                    let box_cells = units[18 + box_id].1;
                    if let Some(step) =
                        self.eliminate_locked_digit(box_cells.into_iter(), &line_hits, digit, bit)
                    {
                        return Some(step);
                    }
                }
            }
        }
        None
    }

    fn apply_naked_subset(
        &mut self,
        units: &[(UnitKind, [usize; 9]); 27],
        size: usize,
        technique: SolvingTechnique,
    ) -> Option<StepOutcome> {
        for &(_, cells) in units {
            let eligible: Vec<usize> = cells
                .iter()
                .copied()
                .filter(|&idx| {
                    let count = self.candidates[idx].count_ones() as usize;
                    self.values[idx] == 0 && (2..=size).contains(&count)
                })
                .collect();
            if eligible.len() < size {
                continue;
            }
            if size == 2 {
                for i in 0..eligible.len() {
                    for j in (i + 1)..eligible.len() {
                        let union = self.candidates[eligible[i]] | self.candidates[eligible[j]];
                        if union.count_ones() == 2 {
                            let subset = [eligible[i], eligible[j]];
                            let eliminated = self.eliminate_mask_from_unit(&cells, &subset, union);
                            if !eliminated.is_empty() {
                                return Some(StepOutcome::Eliminated {
                                    technique,
                                    highlights: subset.to_vec(),
                                    focus_candidates: pairs_for_cells(
                                        &subset,
                                        &self.candidates,
                                        union,
                                    ),
                                    eliminate_candidates: eliminated,
                                });
                            }
                        }
                    }
                }
            } else if size == 3 {
                for i in 0..eligible.len() {
                    for j in (i + 1)..eligible.len() {
                        for k in (j + 1)..eligible.len() {
                            let union = self.candidates[eligible[i]]
                                | self.candidates[eligible[j]]
                                | self.candidates[eligible[k]];
                            if union.count_ones() == 3 {
                                let subset = [eligible[i], eligible[j], eligible[k]];
                                let eliminated =
                                    self.eliminate_mask_from_unit(&cells, &subset, union);
                                if !eliminated.is_empty() {
                                    return Some(StepOutcome::Eliminated {
                                        technique,
                                        highlights: subset.to_vec(),
                                        focus_candidates: pairs_for_cells(
                                            &subset,
                                            &self.candidates,
                                            union,
                                        ),
                                        eliminate_candidates: eliminated,
                                    });
                                }
                            }
                        }
                    }
                }
            }
        }
        None
    }

    fn eliminate_mask_from_unit(
        &mut self,
        unit: &[usize; 9],
        keep: &[usize],
        remove_mask: u16,
    ) -> Vec<(usize, u8)> {
        let mut eliminated = Vec::new();
        for &idx in unit {
            if !keep.contains(&idx) && self.values[idx] == 0 {
                let removed = self.candidates[idx] & remove_mask;
                if removed != 0 {
                    for digit in mask_digits(removed) {
                        eliminated.push((idx, digit));
                    }
                    self.candidates[idx] &= !remove_mask;
                }
            }
        }
        eliminated
    }

    fn apply_hidden_subset(
        &mut self,
        units: &[(UnitKind, [usize; 9]); 27],
        size: usize,
        technique: SolvingTechnique,
    ) -> Option<StepOutcome> {
        for &(_, cells) in units {
            let mut digit_positions = [0_u16; 9];
            for (pos, &idx) in cells.iter().enumerate() {
                if self.values[idx] != 0 {
                    continue;
                }
                let m = self.candidates[idx];
                for (d, slot) in digit_positions.iter_mut().enumerate() {
                    if (m & (1_u16 << d)) != 0 {
                        *slot |= 1_u16 << pos;
                    }
                }
            }
            let eligible_digits: Vec<usize> = (0..9)
                .filter(|&d| {
                    let count = digit_positions[d].count_ones() as usize;
                    (2..=size).contains(&count)
                })
                .collect();
            if eligible_digits.len() < size {
                continue;
            }
            if size == 2 {
                for i in 0..eligible_digits.len() {
                    for j in (i + 1)..eligible_digits.len() {
                        let (d1, d2) = (eligible_digits[i], eligible_digits[j]);
                        let pos_union = digit_positions[d1] | digit_positions[d2];
                        if pos_union.count_ones() == 2 {
                            let keep_digits = (1_u16 << d1) | (1_u16 << d2);
                            if let Some(summary) =
                                self.restrict_unit_positions(&cells, pos_union, keep_digits)
                            {
                                return Some(StepOutcome::Eliminated {
                                    technique,
                                    highlights: summary.highlights,
                                    focus_candidates: summary.focus_candidates,
                                    eliminate_candidates: summary.eliminate_candidates,
                                });
                            }
                        }
                    }
                }
            } else if size == 3 {
                for i in 0..eligible_digits.len() {
                    for j in (i + 1)..eligible_digits.len() {
                        for k in (j + 1)..eligible_digits.len() {
                            let (d1, d2, d3) =
                                (eligible_digits[i], eligible_digits[j], eligible_digits[k]);
                            let pos_union =
                                digit_positions[d1] | digit_positions[d2] | digit_positions[d3];
                            if pos_union.count_ones() == 3 {
                                let keep_digits = (1_u16 << d1) | (1_u16 << d2) | (1_u16 << d3);
                                if let Some(summary) =
                                    self.restrict_unit_positions(&cells, pos_union, keep_digits)
                                {
                                    return Some(StepOutcome::Eliminated {
                                        technique,
                                        highlights: summary.highlights,
                                        focus_candidates: summary.focus_candidates,
                                        eliminate_candidates: summary.eliminate_candidates,
                                    });
                                }
                            }
                        }
                    }
                }
            }
        }
        None
    }

    fn restrict_unit_positions(
        &mut self,
        cells: &[usize; 9],
        pos_mask: u16,
        keep_digits: u16,
    ) -> Option<EliminationSummary> {
        let mut changed = false;
        let mut highlights = Vec::new();
        let mut focus_candidates = Vec::new();
        let mut eliminate_candidates = Vec::new();
        for (pos, &idx) in cells.iter().enumerate() {
            if (pos_mask & (1_u16 << pos)) != 0 {
                highlights.push(idx);
                let prev = self.candidates[idx];
                let next = prev & keep_digits;
                for digit in mask_digits(next) {
                    focus_candidates.push((idx, digit));
                }
                let stripped = prev & !keep_digits;
                if stripped != 0 {
                    for digit in mask_digits(stripped) {
                        eliminate_candidates.push((idx, digit));
                    }
                    self.candidates[idx] = next;
                    changed = true;
                }
            }
        }
        changed.then_some(EliminationSummary {
            highlights,
            focus_candidates,
            eliminate_candidates,
        })
    }

    fn apply_x_wing(&mut self) -> Option<StepOutcome> {
        for digit in 1..=9_u8 {
            let bit = 1_u16 << (digit - 1);
            if let Some(step) = self.apply_x_wing_axis(digit, bit, true) {
                return Some(step);
            }
            if let Some(step) = self.apply_x_wing_axis(digit, bit, false) {
                return Some(step);
            }
        }
        None
    }

    /// Detects an X-Wing along rows (`by_row = true`) or columns (`by_row = false`).
    fn apply_x_wing_axis(&mut self, digit: u8, bit: u16, by_row: bool) -> Option<StepOutcome> {
        let cell_at = |primary: usize, secondary: usize| -> usize {
            if by_row {
                primary * 9 + secondary
            } else {
                secondary * 9 + primary
            }
        };

        let mut lines: Vec<(usize, u16)> = Vec::new();
        for p in 0..9 {
            let mut mask = 0_u16;
            for s in 0..9 {
                let idx = cell_at(p, s);
                if self.values[idx] == 0 && (self.candidates[idx] & bit) != 0 {
                    mask |= 1 << s;
                }
            }
            if mask.count_ones() == 2 {
                lines.push((p, mask));
            }
        }

        for i in 0..lines.len() {
            for j in (i + 1)..lines.len() {
                if lines[i].1 != lines[j].1 {
                    continue;
                }
                let (p1, mask) = lines[i];
                let p2 = lines[j].0;
                let mut eliminated = Vec::new();
                for p in 0..9 {
                    if p == p1 || p == p2 {
                        continue;
                    }
                    for s in 0..9 {
                        if (mask & (1 << s)) != 0 {
                            let idx = cell_at(p, s);
                            if self.values[idx] == 0 && (self.candidates[idx] & bit) != 0 {
                                self.candidates[idx] &= !bit;
                                eliminated.push((idx, digit));
                            }
                        }
                    }
                }
                if !eliminated.is_empty() {
                    let s1 = mask.trailing_zeros() as usize;
                    let s2 = (mask & !(1 << s1)).trailing_zeros() as usize;
                    let highlights = vec![
                        cell_at(p1, s1),
                        cell_at(p1, s2),
                        cell_at(p2, s1),
                        cell_at(p2, s2),
                    ];
                    let focus_candidates = highlights.iter().map(|&idx| (idx, digit)).collect();
                    return Some(StepOutcome::Eliminated {
                        technique: SolvingTechnique::XWing,
                        highlights,
                        focus_candidates,
                        eliminate_candidates: eliminated,
                    });
                }
            }
        }
        None
    }

    fn apply_xy_wing(&mut self) -> Option<StepOutcome> {
        let bivalues: Vec<usize> = (0..81)
            .filter(|&i| self.values[i] == 0 && self.candidates[i].count_ones() == 2)
            .collect();

        for &pivot in &bivalues {
            let pm = self.candidates[pivot];
            let x_bit = pm & pm.wrapping_neg();
            let y_bit = pm ^ x_bit;
            let wings: Vec<usize> = bivalues
                .iter()
                .copied()
                .filter(|&w| w != pivot && shares_peer(pivot, w))
                .collect();

            for i in 0..wings.len() {
                for j in (i + 1)..wings.len() {
                    let (w1, w2) = (wings[i], wings[j]);
                    let (m1, m2) = (self.candidates[w1], self.candidates[w2]);
                    let valid = ((m1 & x_bit) != 0
                        && (m1 & y_bit) == 0
                        && (m2 & y_bit) != 0
                        && (m2 & x_bit) == 0
                        && (m1 ^ x_bit) == (m2 ^ y_bit))
                        || ((m1 & y_bit) != 0
                            && (m1 & x_bit) == 0
                            && (m2 & x_bit) != 0
                            && (m2 & y_bit) == 0
                            && (m1 ^ y_bit) == (m2 ^ x_bit));
                    if !valid {
                        continue;
                    }
                    let z_bit = (m1 & m2) & !pm;
                    if z_bit.count_ones() != 1 {
                        continue;
                    }
                    #[allow(clippy::cast_possible_truncation)]
                    let z_digit = (z_bit.trailing_zeros() as u8) + 1;
                    let mut eliminated = Vec::new();
                    for target in 0..81 {
                        if target != pivot
                            && target != w1
                            && target != w2
                            && self.values[target] == 0
                            && (self.candidates[target] & z_bit) != 0
                            && shares_peer(target, w1)
                            && shares_peer(target, w2)
                        {
                            self.candidates[target] &= !z_bit;
                            eliminated.push((target, z_digit));
                        }
                    }
                    if !eliminated.is_empty() {
                        let highlights = vec![pivot, w1, w2];
                        return Some(StepOutcome::Eliminated {
                            technique: SolvingTechnique::XYWing,
                            focus_candidates: pairs_for_cells(
                                &highlights,
                                &self.candidates,
                                Self::ALL_MASK,
                            ),
                            highlights,
                            eliminate_candidates: eliminated,
                        });
                    }
                }
            }
        }
        None
    }

    fn apply_swordfish(&mut self) -> Option<StepOutcome> {
        for digit in 1..=9_u8 {
            let bit = 1_u16 << (digit - 1);
            let mut row_cols: Vec<(usize, u16)> = Vec::new();
            for r in 0..9 {
                let mut cols = 0_u16;
                for c in 0..9 {
                    let idx = r * 9 + c;
                    if self.values[idx] == 0 && (self.candidates[idx] & bit) != 0 {
                        cols |= 1 << c;
                    }
                }
                if (2..=3).contains(&cols.count_ones()) {
                    row_cols.push((r, cols));
                }
            }
            for i in 0..row_cols.len() {
                for j in (i + 1)..row_cols.len() {
                    for k in (j + 1)..row_cols.len() {
                        let union = row_cols[i].1 | row_cols[j].1 | row_cols[k].1;
                        if union.count_ones() != 3 {
                            continue;
                        }
                        let (r1, r2, r3) = (row_cols[i].0, row_cols[j].0, row_cols[k].0);
                        let mut eliminated = Vec::new();
                        for r in 0..9 {
                            if r == r1 || r == r2 || r == r3 {
                                continue;
                            }
                            for c in 0..9 {
                                if (union & (1 << c)) != 0 {
                                    let idx = r * 9 + c;
                                    if self.values[idx] == 0 && (self.candidates[idx] & bit) != 0 {
                                        self.candidates[idx] &= !bit;
                                        eliminated.push((idx, digit));
                                    }
                                }
                            }
                        }
                        if !eliminated.is_empty() {
                            let mut highlights = Vec::new();
                            for &r in &[r1, r2, r3] {
                                for c in 0..9 {
                                    if (union & (1 << c)) != 0 {
                                        let idx = r * 9 + c;
                                        if self.values[idx] == 0
                                            && (self.candidates[idx] & bit) != 0
                                        {
                                            highlights.push(idx);
                                        }
                                    }
                                }
                            }
                            let focus_candidates =
                                highlights.iter().map(|&idx| (idx, digit)).collect();
                            return Some(StepOutcome::Eliminated {
                                technique: SolvingTechnique::Swordfish,
                                highlights,
                                focus_candidates,
                                eliminate_candidates: eliminated,
                            });
                        }
                    }
                }
            }
        }
        None
    }

    /// Bounded 1-level bivalue forcing chain: tests each candidate of the smallest-domain
    /// empty cell using singles propagation; eliminates any candidate that leads to a
    /// direct contradiction.
    fn apply_forcing_chain(&mut self, units: &[(UnitKind, [usize; 9]); 27]) -> Option<StepOutcome> {
        let mut cells: Vec<(usize, u32)> = (0..81)
            .filter(|&i| self.values[i] == 0 && self.candidates[i].count_ones() >= 2)
            .map(|i| (i, self.candidates[i].count_ones()))
            .collect();
        cells.sort_by_key(|&(_, count)| count);

        for (idx, _) in cells.into_iter().take(12) {
            let mut mask = self.candidates[idx];
            while mask != 0 {
                #[allow(clippy::cast_possible_truncation)]
                let digit = (mask.trailing_zeros() as u8) + 1;
                let bit = 1_u16 << (digit - 1);
                mask &= mask - 1;

                let mut probe = self.clone();
                if !probe.assign(idx, digit) || probe.propagate_singles_hits_contradiction(units) {
                    self.candidates[idx] &= !bit;
                    return Some(StepOutcome::Eliminated {
                        technique: SolvingTechnique::ForcingChain,
                        highlights: vec![idx],
                        focus_candidates: Vec::new(),
                        eliminate_candidates: vec![(idx, digit)],
                    });
                }
            }
        }
        None
    }

    fn propagate_singles_hits_contradiction(
        &mut self,
        units: &[(UnitKind, [usize; 9]); 27],
    ) -> bool {
        loop {
            if self.has_contradiction() {
                return true;
            }
            if self.is_solved() {
                return false;
            }
            if self.find_naked_single().is_some() {
                continue;
            }
            if self.find_hidden_single(units).is_some() {
                continue;
            }
            if self.apply_locked_candidates(units).is_some() {
                continue;
            }
            return self.has_contradiction();
        }
    }
}
