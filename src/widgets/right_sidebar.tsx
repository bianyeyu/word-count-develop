import React from "react";
import { renderWidget, usePlugin, useTrackerPlugin } from "@remnote/plugin-sdk";
import { TrackedList } from "../components/TrackedList";
import {
  INCLUDE_BACK_TEXT_SETTING,
  SYNC_SLOTS_SETTING,
  TrackedRemCount,
  WORD_COUNT_ALL_POWERUP,
  WORD_COUNT_POWERUP,
  collectTrackedRems,
  syncAllTrackedSlots,
} from "../utils/wordCount";

function RightSidebar() {
  const plugin = usePlugin();
  const [refreshTick, reload] = React.useReducer((n: number) => n + 1, 0);

  // undefined while loading, null on failure, [] only for a successful empty result.
  const rows = useTrackerPlugin(
    async (reader): Promise<TrackedRemCount[] | null> => {
      try {
        const includeBack = await reader.settings.getSetting<boolean>(INCLUDE_BACK_TEXT_SETTING);
        const tracked = await collectTrackedRems(reader, includeBack ?? true);
        return tracked.map(({ item }) => item);
      } catch (error) {
        console.error("Word Count: could not read tracked Rems", error);
        return null;
      }
    },
    [refreshTick]
  );

  async function openRem(id: string) {
    const rem = await plugin.rem.findOne(id);
    if (!rem) {
      reload();
      throw new Error("Rem no longer available");
    }
    await plugin.window.openRem(rem);
  }

  async function stopTracking(row: TrackedRemCount) {
    try {
      const rem = await plugin.rem.findOne(row.remId);
      if (!rem) return;
      if (row.hasAll) await rem.removePowerup(WORD_COUNT_ALL_POWERUP);
      if (row.hasSingle) await rem.removePowerup(WORD_COUNT_POWERUP);
    } finally {
      // Re-read both tags even if only one of the removals succeeded.
      reload();
    }
  }

  async function refreshCounts() {
    try {
      const sync = await plugin.settings.getSetting<boolean>(SYNC_SLOTS_SETTING);
      if (sync !== false) await syncAllTrackedSlots(plugin);
    } finally {
      reload();
    }
  }

  return (
    <TrackedList
      rows={rows}
      onOpen={openRem}
      onStop={stopTracking}
      onRefresh={refreshCounts}
      onRetry={reload}
    />
  );
}

renderWidget(RightSidebar);
