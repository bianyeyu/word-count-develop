# Word Count

Track word and character counts in the **Right Sidebar** or fill **Number** columns in Advanced Tables.

## Usage

### 1. Start tracking a Rem or document

Focus any Rem or document, type `/`, and run one of these commands:

- **`/Word Count`** — Tracks the word and character count of the current Rem only (`#WordCount`).
- **`/Word Count (Including Sub-Rems)`** — Tracks the word and character count of the Rem plus all of its nested sub-Rems (`#WordCountAll`).

Each Rem has one tracking scope. Run the other command on the same Rem to switch. If both tags are present when the plugin starts, it keeps `#WordCountAll` to preserve the previous sidebar count.

### 2. View and manage counts in the Right Sidebar

Open **Word Count** in the **Right Sidebar** to see all tracked Rems.

- Click a Rem title to open it. Click the **?** button to see what the icons mean.
- Click **Rems**, **Words**, or **Chars** to sort by title, word count, or character count. Click the same heading again to reverse the order.
- Choose **… → Stop tracking** to remove the tracking tags from a Rem. The Rem itself stays in your notes.
- Counts update as you edit. Click the refresh icon to recalculate them manually.

### 3. Add automatic counts to an Advanced Table

1. Add an empty column and set **Property Type** to **Number**.
2. Click the column heading and choose **Word Count…** from the main column menu.
3. Choose **Words** or **Characters**. Enable **Include sub-Rems** to count nested notes.
4. Click **Apply**. Repeat with a second column to show both counts.

The plugin counts each row's main Rem. It skips property cells. All rows using this property are updated, including new rows and rows hidden by a filter. If the column already has values, the plugin asks before replacing them. Once enabled, the plugin manages that whole column.

To keep the last numbers and restore the column to a regular Number column, choose **Word Count… → Turn off**. The column works independently of the sidebar and does not add tracking tags to your rows.

### 4. Sidebar tag properties

With sync enabled, the plugin saves **Words** and **Characters** as numeric properties of the active tracking tag. Open the tag from a tracked Rem and choose **View Configuration** to inspect the two property definitions.

### 5. Settings & language support

- Supports both Latin/alphanumeric words and CJK (Chinese, Japanese, Korean) characters.
- In **Settings > Plugins > word-count**, you can toggle:
  - **Sync counts to Table properties** (enabled by default, applies only to the sidebar tracking tags)
  - **Include flashcard back text** (enabled by default)

<!-- ignore-after -->
