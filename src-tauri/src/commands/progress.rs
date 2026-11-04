use std::sync::Mutex;

use tauri::ipc::Channel;

use crate::progress::{Progress, ProgressEvent};

#[derive(Default)]
struct Throttle(Option<(String, usize, usize)>);

impl Throttle {
    fn allows(&mut self, event: &ProgressEvent) -> bool {
        let (Some(done), Some(total)) = (event.done, event.total) else {
            return true;
        };
        if let Some((phase, last_done, last_total)) = &self.0 {
            if *phase == event.phase && *last_total == total {
                let stride = (total / 100).max(1);
                if done < total && done.saturating_sub(*last_done) < stride {
                    return false;
                }
            }
        }
        self.0 = Some((event.phase.clone(), done, total));
        true
    }
}

/// Turns parser progress into IPC messages on one command call's channel.
///
/// A ticking loop can run thousands of times on a large project, and every
/// message is a React render in the webview, so a count is only forwarded when
/// it has advanced by about one percent (or finished). Stage changes always go
/// through: they carry no count and are what names the current step.
pub struct ChannelProgress {
    channel: Channel<ProgressEvent>,
    throttle: Mutex<Throttle>,
}

impl ChannelProgress {
    pub fn new(channel: Channel<ProgressEvent>) -> ChannelProgress {
        ChannelProgress {
            channel,
            throttle: Mutex::new(Throttle::default()),
        }
    }
}

impl Progress for ChannelProgress {
    fn report(&self, event: ProgressEvent) {
        if !self.throttle.lock().unwrap().allows(&event) {
            return;
        }
        let _ = self.channel.send(event);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn step(done: usize, total: usize) -> ProgressEvent {
        ProgressEvent::step("imports", "Resolving imports", done, total)
    }

    #[test]
    fn lets_a_stage_through_every_time() {
        let mut throttle = Throttle::default();
        assert!(throttle.allows(&ProgressEvent::stage("walk", "Finding files")));
        assert!(throttle.allows(&ProgressEvent::stage("walk", "Finding files")));
    }

    #[test]
    fn forwards_about_one_percent_of_a_long_count() {
        let mut throttle = Throttle::default();
        assert!(throttle.allows(&step(0, 1000)));
        assert!(!throttle.allows(&step(1, 1000)));
        assert!(throttle.allows(&step(10, 1000)));
        assert!(!throttle.allows(&step(11, 1000)));
        assert!(throttle.allows(&step(1000, 1000)));
    }

    #[test]
    fn a_new_phase_is_never_suppressed() {
        let mut throttle = Throttle::default();
        assert!(throttle.allows(&step(0, 1000)));
        assert!(!throttle.allows(&step(1, 1000)));
        assert!(throttle.allows(&ProgressEvent::step("scan", "Scanning files", 1, 1000)));
    }
}
