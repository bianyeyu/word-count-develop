import {
  AppEvents,
  PluginCommandMenuLocation,
  PluginRem,
  PropertyType,
  RNPlugin,
  WidgetLocation,
} from "@remnote/plugin-sdk";
import { getRemCounts, INCLUDE_BACK_TEXT_SETTING } from "./wordCount";

const BINDINGS_KEY = "table-count-columns-v1";
const POPUP = "column_settings";
export type Metric = "words" | "characters";
export interface ColumnBinding {
  columnId: string;
  tagId: string;
  metric: Metric;
  includeChildren: boolean;
}
export interface ColumnContext {
  columnId: string;
  tagId: string;
  name: string;
}

export async function bindings(plugin: RNPlugin): Promise<ColumnBinding[]> {
  return (await plugin.storage.getSynced<ColumnBinding[]>(BINDINGS_KEY)) ?? [];
}

async function numberColumn(plugin: RNPlugin, id: string) {
  const column = await plugin.rem.findOne(id);
  if (
    !column?.parent ||
    !(await column.isProperty()) ||
    (await column.getPropertyType()) !== PropertyType.NUMBER
  )
    return;
  return column;
}

async function cellText(plugin: RNPlugin, row: PluginRem, columnId: string) {
  const value = await row.getTagPropertyValue(columnId);
  if (value == null) return "";
  if (!Array.isArray(value)) return String(value).trim();
  return value.length ? (await plugin.richText.toString(value)).trim() : "";
}

// The property is shared by every view. Never infer its scope from the visible row IDs.
export async function saveColumn(
  plugin: RNPlugin,
  context: ColumnContext,
  metric: Metric | "none",
  includeChildren: boolean,
  replace: boolean
): Promise<"confirm" | "saved"> {
  const { columnId, tagId } = context;
  const column = await numberColumn(plugin, columnId);
  if (!column || column.parent !== tagId) throw new Error("Column changed");
  const current = await bindings(plugin);
  if (
    metric !== "none" &&
    !replace &&
    !current.some((b) => b.columnId === columnId && b.tagId === tagId)
  ) {
    const tag = await plugin.rem.findOne(tagId);
    if (!tag) throw new Error("Tag not found");
    const rows = await tag.taggedRem();
    for (let i = 0; i < rows.length; i += 16) {
      const values = await Promise.all(
        rows.slice(i, i + 16).map((row) => cellText(plugin, row, columnId))
      );
      if (values.some(Boolean)) return "confirm";
    }
  }
  const verified = await numberColumn(plugin, columnId);
  if (verified?.parent !== tagId) throw new Error("Column changed");
  const next = (await bindings(plugin)).filter((b) => b.columnId !== columnId);
  if (metric !== "none") next.push({ columnId, tagId, metric, includeChildren });
  await plugin.storage.setSynced(BINDINGS_KEY, next);
  return "saved";
}

export async function syncColumns(
  plugin: RNPlugin,
  configs: ColumnBinding[],
  active: () => boolean
) {
  const includeBack =
    (await plugin.settings.getSetting<boolean>(INCLUDE_BACK_TEXT_SETTING)) ?? true;
  const tables = new Map<string, ColumnBinding[]>();
  for (const config of configs) {
    const column = await numberColumn(plugin, config.columnId);
    // Deleted, moved or retyped columns must never receive a stale write.
    if (column?.parent !== config.tagId) continue;
    if (!tables.has(config.tagId)) tables.set(config.tagId, []);
    tables.get(config.tagId)!.push(config);
  }

  let failures = 0;
  for (const [tagId, columns] of tables) {
    const tag = await plugin.rem.findOne(tagId);
    if (!tag || !active()) continue;
    const rows = await tag.taggedRem();
    const countRow = async (row: PluginRem) => {
      if (!active()) return;
      const memo = new Map<boolean, Awaited<ReturnType<typeof getRemCounts>>>();
      for (const col of columns) {
        if (!active()) return;
        let counts = memo.get(col.includeChildren);
        if (!counts) {
          counts = await getRemCounts(plugin, row, col.includeChildren, includeBack);
          memo.set(col.includeChildren, counts);
        }
        const value = String(counts[col.metric]);
        if ((await cellText(plugin, row, col.columnId)) === value || !active()) continue;
        const target = await numberColumn(plugin, col.columnId);
        if (target?.parent !== tagId || !active()) continue;
        await row.setTagPropertyValue(col.columnId, [value]);
      }
    };
    // Limit parallel SDK requests on large tables.
    for (let i = 0; i < rows.length && active(); i += 6) {
      const batch = await Promise.allSettled(rows.slice(i, i + 6).map(countRow));
      failures += batch.filter((result) => result.status === "rejected").length;
    }
  }
  if (failures) throw new Error(`Could not update ${failures} table rows`);
}

export async function registerColumns(plugin: RNPlugin) {
  await plugin.app.registerWidget(POPUP, WidgetLocation.Popup, {
    dimensions: { width: 360, height: "auto" },
  });
  await plugin.app.registerMenuItem({
    id: "configure-word-count-column",
    name: "Word Count…",
    location: PluginCommandMenuLocation.PropertyConfigMenu,
    action: async ({ columnPropertyId }: { columnPropertyId: string }) => {
      const column = columnPropertyId && (await numberColumn(plugin, columnPropertyId));
      if (!column || !column.parent) {
        await plugin.app.toast("Set the column’s Property Type to Number first.");
        return;
      }
      const name = column.text && (await plugin.richText.toString(column.text));
      const context: ColumnContext = {
        columnId: column._id,
        tagId: column.parent,
        name: name || "Untitled Property",
      };
      await plugin.widget.openPopup(POPUP, context, true);
    },
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let queued = false;
  let stopped = false;
  let revision = 0;
  let latest: ColumnBinding[] = [];

  async function update() {
    if (running) {
      queued = true;
      return;
    }
    if (!latest.length || stopped) return;
    running = true;
    const started = revision;
    try {
      await syncColumns(plugin, latest, () => !stopped && revision === started);
    } catch (error) {
      console.error("Word Count: failed to sync bound columns", error);
    } finally {
      running = false;
      if (queued) {
        queued = false;
        schedule();
      }
    }
  }

  function schedule() {
    if (!latest.length || stopped) return;
    clearTimeout(timer);
    timer = setTimeout(update, 1500);
  }
  const events = [AppEvents.EditorTextEdited, AppEvents.GlobalRemChanged, AppEvents.SettingChanged];
  function listen(enabled: boolean) {
    for (const event of events) {
      if (enabled) plugin.event.addListener(event, undefined, schedule);
      else plugin.event.removeListener(event, undefined, schedule);
    }
  }
  // Subscribe to the persisted setting across widgets, including removal via None.
  const unsubscribe = plugin.track(async (reader) => {
    const next = await bindings(reader);
    if (stopped) return;
    revision++;
    if (!!next.length !== !!latest.length) listen(next.length > 0);
    latest = next;
    clearTimeout(timer);
    // Keep the settings subscription responsive while large tables are filling.
    void update();
  });
  return () => {
    stopped = true;
    clearTimeout(timer);
    unsubscribe();
    if (latest.length) listen(false);
  };
}
