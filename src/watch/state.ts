const layers = ["gateway", "dns", "internet"] as const;
export type Layer = (typeof layers)[number];
export type Sample = Record<Layer, boolean>;
const failuresToDrop = 2,
  successesToRecover = 1;
export interface Transition {
  type: "transition";
  ts: string;
  layer: Layer;
  from: "up" | "down";
  to: "up" | "down";
  afterMs: number;
  outageMs?: number;
}

export function monitor(now: () => number) {
  const start = now();
  const state = () => ({ up: true, changed: start, streak: 0 });
  const states = { gateway: state(), dns: state(), internet: state() };
  let ticks = 0,
    skippedTicks = 0,
    outages = 0,
    downMs = 0,
    longestMs = 0;
  let longestLayer: Layer | undefined, downSince: number | undefined;
  function record(sample: Sample) {
    const time = now(),
      events: Transition[] = [];
    ticks++;
    for (const layer of layers) {
      const s = states[layer];
      s.streak = sample[layer] === s.up ? 0 : s.streak + 1;
      if (s.streak < (s.up ? failuresToDrop : successesToRecover)) continue;
      const afterMs = time - s.changed;
      events.push({
        type: "transition",
        ts: new Date(time).toISOString(),
        layer,
        from: s.up ? "up" : "down",
        to: s.up ? "down" : "up",
        afterMs,
        ...(s.up ? {} : { outageMs: afterMs }),
      });
      if (s.up) outages++;
      else if (afterMs > longestMs) {
        longestMs = afterMs;
        longestLayer = layer;
      }
      s.changed = time;
      s.up = !s.up;
      s.streak = 0;
    }
    if (layers.some((l) => !states[l].up)) downSince ??= time;
    else if (downSince !== undefined) {
      downMs += time - downSince;
      downSince = undefined;
    }
    return events;
  }
  function summary() {
    const time = now(),
      watchedMs = time - start;
    const unavailable =
      downMs + (downSince === undefined ? 0 : time - downSince);
    let longest = longestMs,
      layer = longestLayer;
    for (const l of layers) {
      const s = states[l];
      if (!s.up && time - s.changed > longest) {
        longest = time - s.changed;
        layer = l;
      }
    }
    return {
      type: "summary" as const,
      ts: new Date(time).toISOString(),
      watchedMs,
      ticks,
      skippedTicks,
      outages,
      longestMs: longest,
      longestLayer: layer,
      availabilityPct: watchedMs
        ? Math.round(1000 * (1 - unavailable / watchedMs)) / 10
        : 100,
      down: layers.filter((l) => !states[l].up),
    };
  }
  let busy = false;
  async function tick(
    probe: () => Promise<Sample>,
    emit: (events: Transition[]) => Promise<void>,
  ) {
    if (busy) {
      skippedTicks++;
      return;
    }
    busy = true;
    try {
      await emit(record(await probe()));
    } finally {
      busy = false;
    }
  }
  return { record, summary, tick };
}
