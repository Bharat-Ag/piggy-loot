import { EventEmitter } from "node:events";

/**
 * In-memory pub/sub for pushing real-time events (currently just
 * "force-logout") to a specific user's open SSE connections - see
 * `streamAuthEvents`/`logoutOtherDevices` in `auth.controller.js`.
 *
 * NOTE: this only reaches connections held by *this* Node process. It's
 * fine for a single-instance deployment (what this project runs), but
 * wouldn't fan out across multiple server instances without a shared
 * broker (e.g. Redis pub/sub) - worth knowing before scaling horizontally.
 */
const emitter = new EventEmitter();
// Many browser tabs/devices per user could each hold a connection - don't
// warn as if this were a leak.
emitter.setMaxListeners(0);

// channelFor : Who should recieve this event
// user:123
//    |
//    |
// force_logout
// Only user 123 receives it.

function channelFor(userId) {
  return `user:${userId}`;
}

/** Sends `event` to every connection currently subscribed for `userId`. */
export function publishToUser(userId, event) {
  emitter.emit(channelFor(userId), event);
}

/** Subscribes `listener` to events for `userId`; returns an unsubscribe function. */
export function subscribeToUser(userId, listener) {
  const channel = channelFor(userId);
  emitter.on(channel, listener);
  return () => emitter.off(channel, listener);
}
