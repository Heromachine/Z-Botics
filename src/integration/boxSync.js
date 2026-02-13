"use strict";

var boxSync = {
    lastSeq: null,
    intervalId: null,
    pollMs: 750
};

function clampBoxCoord(value, maxExclusive) {
    if (!Number.isFinite(value)) return 0;
    var wrapped = Math.floor(value) % maxExclusive;
    return wrapped < 0 ? wrapped + maxExclusive : wrapped;
}

function applyExternalBoxCommand(payload) {
    if (!payload || typeof payload !== "object") return;
    if (payload.seq === undefined || payload.seq === null) return;
    if (boxSync.lastSeq === payload.seq) return;

    var x = clampBoxCoord(Number(payload.x), map.width);
    var y = clampBoxCoord(Number(payload.y), map.height);
    var size = Number(payload.size);

    cube.x = x;
    cube.y = y;
    if (Number.isFinite(size)) {
        cube.size = Math.max(20, Math.min(300, Math.floor(size)));
    }

    boxSync.lastSeq = payload.seq;
    console.log("[box-sync] Applied external box command:", payload);
}

function pollExternalBoxCommands() {
    fetch("data/boxTrigger.json?ts=" + Date.now(), { cache: "no-store" })
        .then(function(resp) {
            if (!resp.ok) return null;
            return resp.json();
        })
        .then(function(data) {
            if (data) applyExternalBoxCommand(data);
        })
        .catch(function() {
            // Ignore transient read failures (e.g., while Python writes temp file).
        });
}

function startExternalBoxSync() {
    if (boxSync.intervalId) return;
    pollExternalBoxCommands();
    boxSync.intervalId = setInterval(pollExternalBoxCommands, boxSync.pollMs);
}
