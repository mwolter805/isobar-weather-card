/**
 * When each sensor was last heard from. The browser's state objects carry only
 * last_updated, which does not move while a sensor keeps reporting the same value,
 * and the REST API serves a cached copy. A template reads the live attribute and,
 * unlike the REST template endpoint, needs no administrator account.
 */
import type { HomeAssistant } from "../types";

const TEMPLATE =
  "[{% for id in ids %}{% set s = states[id] %}{{ s.last_reported.timestamp() if s else 0 }}{{ ',' if not loop.last }}{% endfor %}]";

const TIMEOUT = 10000;

/** Milliseconds since the epoch for each entity, in the order asked. */
export async function fetchLastReported(hass: HomeAssistant, ids: string[]): Promise<Map<string, number>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop: (() => void | Promise<void>) | undefined;
  let finished = false;
  const release = () => {
    if (finished && stop) {
      const run = stop;
      stop = undefined;
      void Promise.resolve(run()).catch(() => undefined);
    }
  };
  try {
    const result = await new Promise<unknown>((resolve, reject) => {
      timer = setTimeout(() => reject(new Error("timed out")), TIMEOUT);
      hass.connection
        .subscribeMessage<{ result?: unknown }>((message) => resolve(message.result), {
          type: "render_template",
          template: TEMPLATE,
          variables: { ids },
        })
        .then((unsubscribe) => {
          stop = unsubscribe;
          release();
        }, reject);
    });
    const list: unknown = typeof result === "string" ? JSON.parse(result) : result;
    if (!Array.isArray(list) || list.length !== ids.length) throw new Error("unexpected answer");
    return new Map(ids.map((id, i) => [id, Number(list[i]) * 1000]));
  } finally {
    clearTimeout(timer);
    finished = true;
    release();
  }
}
