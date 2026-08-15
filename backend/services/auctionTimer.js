// Server-side auction timer engine
// Manages countdown timers with 10s initial / 3s bid-reset logic

class AuctionTimerEngine {
  constructor(io) {
    this.io = io;
    this.timers = new Map(); // auctionItemId -> timer state
  }

  // Start a timer for an auction item
  startTimer(sessionCode, auctionItemId, durationMs = 10000) {
    // Clear any existing timer
    this.stopTimer(auctionItemId);

    const state = {
      sessionCode,
      auctionItemId,
      startedAt: Date.now(),
      duration: durationMs,
      remaining: durationMs,
      interval: null,
      onExpire: null,
    };

    // Tick every 100ms
    state.interval = setInterval(() => {
      state.remaining = state.duration - (Date.now() - state.startedAt);

      if (state.remaining <= 0) {
        state.remaining = 0;
        this.stopTimer(auctionItemId);
        this.io.to(sessionCode).emit('timerExpired', { auctionItemId });
        if (state.onExpire) state.onExpire(auctionItemId);
        return;
      }

      this.io.to(sessionCode).emit('timerTick', {
        auctionItemId,
        remaining: Math.max(0, state.remaining),
        total: state.duration,
        percentage: (state.remaining / state.duration) * 100,
        isUrgent: state.remaining <= 3000, // Red zone
      });
    }, 100);

    this.timers.set(auctionItemId, state);
    return state;
  }

  // Reset timer to 3 seconds (on new bid)
  resetToBidTimer(sessionCode, auctionItemId) {
    this.stopTimer(auctionItemId);
    const state = this.startTimer(sessionCode, auctionItemId, 3000);

    this.io.to(sessionCode).emit('timerReset', {
      auctionItemId,
      newDuration: 3000,
    });

    return state;
  }

  // Stop a timer
  stopTimer(auctionItemId) {
    const state = this.timers.get(auctionItemId);
    if (state) {
      clearInterval(state.interval);
      this.timers.delete(auctionItemId);
    }
  }

  // Set callback for when timer expires
  onTimerExpire(auctionItemId, callback) {
    const state = this.timers.get(auctionItemId);
    if (state) {
      state.onExpire = callback;
    }
  }

  // Get remaining time
  getRemaining(auctionItemId) {
    const state = this.timers.get(auctionItemId);
    if (!state) return null;
    return {
      remaining: Math.max(0, state.duration - (Date.now() - state.startedAt)),
      total: state.duration,
    };
  }

  // Stop all timers (cleanup)
  stopAll() {
    for (const [id] of this.timers) {
      this.stopTimer(id);
    }
  }
}

module.exports = AuctionTimerEngine;
