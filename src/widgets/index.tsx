import {
  AppEvents,
  PropertyLocation,
  PropertyType,
  WidgetLocation,
  declareIndexPlugin,
  ReactRNPlugin,
} from "@remnote/plugin-sdk";
import "../style.css";
import "../App.css";
import { registerColumns } from "../utils/tableColumns";
import {
  CHARACTERS_SLOT,
  INCLUDE_BACK_TEXT_SETTING,
  SYNC_SLOTS_SETTING,
  WORD_COUNT_ALL_POWERUP,
  WORD_COUNT_POWERUP,
  WORDS_SLOT,
  getRemCounts,
  readTracking,
  setTrackingScope,
  TrackingScope,
  syncAllTrackedSlots,
  syncRemSlots,
} from "../utils/wordCount";

const COUNT_SLOTS = [
  {
    code: WORDS_SLOT,
    name: "Words",
    propertyType: PropertyType.NUMBER,
    propertyLocation: PropertyLocation.ONLY_IN_TABLE,
    onlyProgrammaticModifying: true,
  },
  {
    code: CHARACTERS_SLOT,
    name: "Characters",
    propertyType: PropertyType.NUMBER,
    propertyLocation: PropertyLocation.ONLY_IN_TABLE,
    onlyProgrammaticModifying: true,
  },
];

let syncTimer: ReturnType<typeof setTimeout> | null = null;
let isSyncing = false;
let needsResync = false;
let stopColumns: (() => void) | undefined;
let stopWatching: (() => void) | undefined;

async function onActivate(plugin: ReactRNPlugin) {
  await plugin.settings.registerBooleanSetting({
    id: SYNC_SLOTS_SETTING,
    title: "Sync counts to Table properties",
    description:
      "Update the Words and Characters properties on the active WordCount or WordCountAll tag. These columns belong to that tag, not to every table.",
    defaultValue: true,
  });

  await plugin.settings.registerBooleanSetting({
    id: INCLUDE_BACK_TEXT_SETTING,
    title: "Include flashcard back text",
    description:
      "Include the answer side (back text) of flashcards when calculating word and character counts.",
    defaultValue: true,
  });

  await plugin.app.registerPowerup({
    name: "WordCount",
    code: WORD_COUNT_POWERUP,
    description: "Track word and character count for this Rem",
    options: {
      slots: COUNT_SLOTS,
    },
  });

  await plugin.app.registerPowerup({
    name: "WordCountAll",
    code: WORD_COUNT_ALL_POWERUP,
    description: "Track word and character count for this Rem including all sub-Rems",
    options: {
      slots: COUNT_SLOTS,
    },
  });

  const runDebouncedSync = () => {
    if (syncTimer) {
      clearTimeout(syncTimer);
    }
    syncTimer = setTimeout(async () => {
      syncTimer = null;
      const syncEnabled = await plugin.settings.getSetting<boolean>(SYNC_SLOTS_SETTING);
      if (syncEnabled === false) return;

      if (isSyncing) {
        needsResync = true;
        return;
      }

      isSyncing = true;
      try {
        await syncAllTrackedSlots(plugin);
      } catch (error) {
        console.error("Word Count: failed to sync table properties:", error);
      } finally {
        isSyncing = false;
        if (needsResync) {
          needsResync = false;
          runDebouncedSync();
        }
      }
    }, 1500);
  };

  // Slash commands and tag changes from RemNote's own UI must not undo each other.
  let queue = Promise.resolve();
  const serialize = (action: () => Promise<void>) => {
    const next = queue.then(action);
    queue = next.catch(() => {});
    return next;
  };

  let previous = new Map<string, TrackingScope>();
  stopWatching = plugin.track(async (reader) => {
    try {
      await serialize(async () => {
        const tracked = await readTracking(reader);
        const current = new Map<string, TrackingScope>();
        let changed = false;
        for (const [id, { rem, hasSingle, hasAll }] of tracked) {
          const old = previous.get(id);
          let scope: TrackingScope = hasAll ? WORD_COUNT_ALL_POWERUP : WORD_COUNT_POWERUP;
          if (hasSingle && hasAll) {
            // Native tag changes: the new tag wins. Legacy pairs keep the old sidebar scope.
            if (old === WORD_COUNT_ALL_POWERUP) scope = WORD_COUNT_POWERUP;
            const keep = scope;
            const remove =
              keep === WORD_COUNT_POWERUP ? WORD_COUNT_ALL_POWERUP : WORD_COUNT_POWERUP;
            if ((await rem.hasPowerup(keep)) && (await rem.hasPowerup(remove))) {
              await rem.removePowerup(remove);
              changed = true;
            }
          }
          current.set(id, scope);
          if (old !== scope) changed = true;
        }
        previous = current;
        if (changed) runDebouncedSync();
      });
    } catch (error) {
      console.error("Word Count: could not reconcile tracking tags", error);
    }
  });

  async function applyTrackingPowerup(powerupCode: TrackingScope, label: string) {
    const focusedRem = await plugin.focus.getFocusedRem();
    if (!focusedRem) {
      await plugin.app.toast("No Rem is currently focused.");
      return;
    }

    try {
      await serialize(async () => {
        await setTrackingScope(focusedRem, powerupCode);
        previous.set(focusedRem._id, powerupCode);
      });
      const countAll = powerupCode === WORD_COUNT_ALL_POWERUP;

      const syncEnabled = await plugin.settings.getSetting<boolean>(SYNC_SLOTS_SETTING);
      if (syncEnabled !== false) {
        const includeBackText =
          (await plugin.settings.getSetting<boolean>(INCLUDE_BACK_TEXT_SETTING)) ?? true;
        const counts = await getRemCounts(plugin, focusedRem, countAll, includeBackText);
        await syncRemSlots(focusedRem, powerupCode, counts.words, counts.characters);
      }

      await plugin.app.toast(`${label} is active. See Word Count in the right sidebar.`);
    } catch (error) {
      console.error(`Error applying ${label} powerup:`, error);
      await plugin.app.toast(`Failed to apply ${label}. See console for details.`);
    }
  }

  await plugin.app.registerCommand({
    id: "word-count",
    name: "Word Count",
    action: async () => {
      await applyTrackingPowerup(WORD_COUNT_POWERUP, "Word Count");
    },
  });

  await plugin.app.registerCommand({
    id: "word-count-all",
    name: "Word Count (Including Sub-Rems)",
    action: async () => {
      await applyTrackingPowerup(WORD_COUNT_ALL_POWERUP, "Word Count (Including Sub-Rems)");
    },
  });

  plugin.event.addListener(AppEvents.EditorTextEdited, undefined, () => {
    runDebouncedSync();
  });

  plugin.event.addListener(AppEvents.SettingChanged, undefined, () => {
    runDebouncedSync();
  });

  stopColumns = await registerColumns(plugin);

  await plugin.app.registerWidget("right_sidebar", WidgetLocation.RightSidebar, {
    dimensions: { height: "auto", width: "auto" },
    widgetTabTitle: "Word Count",
    widgetTabIcon: "https://cdn-icons-png.flaticon.com/512/6134/6134688.png",
  });
}

async function onDeactivate(_: ReactRNPlugin) {
  stopColumns?.();
  stopColumns = undefined;
  stopWatching?.();
  stopWatching = undefined;
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
}

declareIndexPlugin(onActivate, onDeactivate);
