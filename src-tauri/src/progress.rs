use serde::{Deserialize, Serialize};

/// One tick of a long-running scan. `done`/`total` are absent for a stage whose
/// size is not known yet, which is what lets the UI tell a bar from a spinner.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProgressEvent {
    pub phase: String,
    pub label: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub done: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub total: Option<usize>,
}

impl ProgressEvent {
    pub fn stage(phase: &str, label: &str) -> ProgressEvent {
        ProgressEvent {
            phase: phase.to_string(),
            label: label.to_string(),
            done: None,
            total: None,
        }
    }

    pub fn step(phase: &str, label: &str, done: usize, total: usize) -> ProgressEvent {
        ProgressEvent {
            phase: phase.to_string(),
            label: label.to_string(),
            done: Some(done),
            total: Some(total),
        }
    }
}

/// The parser reports through this seam so the same walk can run with progress
/// (a command's channel) or without it (a unit test, a Digest).
pub trait Progress: Send + Sync {
    fn report(&self, event: ProgressEvent);

    fn stage(&self, phase: &str, label: &str) {
        self.report(ProgressEvent::stage(phase, label));
    }

    fn step(&self, phase: &str, label: &str, done: usize, total: usize) {
        self.report(ProgressEvent::step(phase, label, done, total));
    }
}

pub struct NoProgress;

impl Progress for NoProgress {
    fn report(&self, _event: ProgressEvent) {}
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_stage_has_no_counts_and_a_step_has_both() {
        let stage = ProgressEvent::stage("walk", "Finding files");
        assert_eq!(stage.done, None);
        assert_eq!(stage.total, None);

        let step = ProgressEvent::step("imports", "Resolving imports", 2, 5);
        assert_eq!(step.done, Some(2));
        assert_eq!(step.total, Some(5));
    }
}
