import { PluginRem, RNPlugin } from "@remnote/plugin-sdk";

export const WORD_COUNT_POWERUP = "word_count";
export const WORD_COUNT_ALL_POWERUP = "word_count_all";
export const WORDS_SLOT = "words";
export const CHARACTERS_SLOT = "characters";

export const SYNC_SLOTS_SETTING = "sync-table-slots";
export const INCLUDE_BACK_TEXT_SETTING = "include-back-text";

export interface TrackedRemCount {
  remId: string;
  text: string;
  words: number;
  characters: number;
  hasSingle: boolean;
  hasAll: boolean;
  countAll: boolean;
}

const CJK_REGEX = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/g;
const NON_CJK_WORD_REGEX = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;

/**
 * Count non-whitespace characters (works across Latin, CJK, digits, and punctuation).
 */
export function countCharacters(text: string): number {
  if (!text) return 0;
  return text.replace(/\s+/g, "").length;
}

/**
 * Count words accurately for both Latin/alphanumeric languages and CJK scripts:
 * - Each CJK character counts as 1 word
 * - Each non-CJK alphanumeric run (preserving internal apostrophes/hyphens) counts as 1 word
 */
export function countWords(text: string): number {
  if (!text) return 0;
  const cjkMatches = text.match(CJK_REGEX);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;

  const withoutCjk = text.replace(CJK_REGEX, " ");
  const wordMatches = withoutCjk.match(NON_CJK_WORD_REGEX);
  const nonCjkCount = wordMatches ? wordMatches.length : 0;

  return cjkCount + nonCjkCount;
}

export async function getRemCounts(
  plugin: RNPlugin,
  rem: PluginRem,
  countAll: boolean,
  includeBackText: boolean
): Promise<{ text: string; words: number; characters: number }> {
  let characters = 0;
  let words = 0;
  const visited = new Set<string>();

  async function traverse(current: PluginRem, isRoot: boolean) {
    if (visited.has(current._id)) return;
    visited.add(current._id);

    // Skip powerup properties/slots and property definitions on child Rems so
    // metadata/column definitions never pollute the count or cause update loops.
    if (!isRoot) {
      const [isPowerupProp, isPowerupSlot, isProp] = await Promise.all([
        current.isPowerupProperty(),
        current.isPowerupSlot(),
        current.isProperty?.() ?? false,
      ]);
      if (isPowerupProp || isPowerupSlot || isProp) return;

      // Advanced Table cells are child Rems whose front references a column.
      // Exclude the cell itself, even when it is a regular Number property.
      const ref = current.text?.length === 1 ? current.text[0] : undefined;
      if (ref && typeof ref !== "string" && ref.i === "q") {
        const property = await plugin.rem.findOne(ref._id);
        if (await property?.isProperty()) return;
      }
    }

    const frontStr = current.text ? await plugin.richText.toString(current.text) : "";
    characters += countCharacters(frontStr);
    words += countWords(frontStr);

    if (includeBackText && current.backText) {
      const backStr = await plugin.richText.toString(current.backText);
      characters += countCharacters(backStr);
      words += countWords(backStr);
    }

    if (countAll) {
      const children = await current.getChildrenRem();
      for (const child of children) {
        await traverse(child, false);
      }
    }
  }

  await traverse(rem, true);

  const rawTitle = rem.text ? await plugin.richText.toString(rem.text) : "";
  const title = rawTitle.trim() || "(Untitled Rem)";

  return { text: title, words, characters };
}

export type TrackingScope = typeof WORD_COUNT_POWERUP | typeof WORD_COUNT_ALL_POWERUP;

// Read tag memberships separately from counts so enforcing exclusivity never walks subtrees.
export async function readTracking(plugin: RNPlugin) {
  const read = async (code: TrackingScope) => {
    const powerup = await plugin.powerup.getPowerupByCode(code);
    return powerup ? powerup.taggedRem() : [];
  };
  const [single, all] = await Promise.all([read(WORD_COUNT_POWERUP), read(WORD_COUNT_ALL_POWERUP)]);
  const tracked = new Map<string, { rem: PluginRem; hasSingle: boolean; hasAll: boolean }>();
  for (const rem of single) {
    tracked.set(rem._id, { rem, hasSingle: true, hasAll: false });
  }
  for (const rem of all) {
    tracked.set(rem._id, { rem, hasSingle: tracked.has(rem._id), hasAll: true });
  }
  return tracked;
}

export async function setTrackingScope(rem: PluginRem, code: TrackingScope) {
  const other = code === WORD_COUNT_ALL_POWERUP ? WORD_COUNT_POWERUP : WORD_COUNT_ALL_POWERUP;
  // Establish the requested scope before removing the old tag and its computed slots.
  if (!(await rem.hasPowerup(code))) {
    await rem.addPowerup(code);
    if (!(await rem.hasPowerup(code))) throw new Error("Tracking tag was not applied");
  }
  if (await rem.hasPowerup(other)) await rem.removePowerup(other);
}

export async function collectTrackedRems(
  plugin: RNPlugin,
  includeBackText: boolean
): Promise<Array<{ item: TrackedRemCount; rem: PluginRem }>> {
  const tracked = await readTracking(plugin);
  return Promise.all(
    Array.from(tracked.values(), async ({ rem, hasSingle, hasAll }) => {
      const counts = await getRemCounts(plugin, rem, hasAll, includeBackText);
      return {
        rem,
        item: { remId: rem._id, ...counts, hasSingle, hasAll, countAll: hasAll },
      };
    })
  );
}

/**
 * Idempotently sync Words and Characters slots on a tracked Rem.
 * Only writes when the stored value actually differs, preventing sync storms and loops.
 */
export async function syncRemSlots(
  rem: PluginRem,
  powerupCode: string,
  words: number,
  characters: number
): Promise<boolean> {
  const wordsStr = String(words);
  const charsStr = String(characters);

  const [currentWords, currentChars] = await Promise.all([
    rem.getPowerupProperty(powerupCode, WORDS_SLOT),
    rem.getPowerupProperty(powerupCode, CHARACTERS_SLOT),
  ]);

  // A background count can finish after a switch or Stop tracking.
  if (
    String(currentWords ?? "").trim() === wordsStr &&
    String(currentChars ?? "").trim() === charsStr
  )
    return false;
  if (!(await rem.hasPowerup(powerupCode))) return false;
  let updated = false;
  if (String(currentWords ?? "").trim() !== wordsStr) {
    await rem.setPowerupProperty(powerupCode, WORDS_SLOT, [wordsStr]);
    updated = true;
  }
  if (String(currentChars ?? "").trim() !== charsStr) {
    await rem.setPowerupProperty(powerupCode, CHARACTERS_SLOT, [charsStr]);
    updated = true;
  }
  return updated;
}

export async function syncAllTrackedSlots(plugin: RNPlugin): Promise<number> {
  const includeBackText =
    (await plugin.settings.getSetting<boolean>(INCLUDE_BACK_TEXT_SETTING)) ?? true;
  const tracked = await collectTrackedRems(plugin, includeBackText);

  let updatedCount = 0;
  for (const { rem, item } of tracked) {
    // Do not repopulate the outgoing tag if a switch is still in progress.
    if (item.hasAll && item.hasSingle) continue;
    const code = item.countAll ? WORD_COUNT_ALL_POWERUP : WORD_COUNT_POWERUP;
    if (await syncRemSlots(rem, code, item.words, item.characters)) updatedCount++;
  }
  return updatedCount;
}
