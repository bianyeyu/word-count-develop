# Changelog

## 0.7.0 (2026-12-16)

### Added
- **Advanced Table column counts**: Click any Number column header and choose **Word Count…** to automatically fill **Words** or **Characters** for every row (with an optional **Include sub-Rems** toggle), without adding tracking tags or cluttering the right sidebar.
- **Right Sidebar table properties**: Sync **Words** and **Characters** as numeric properties on `#WordCount` and `#WordCountAll` (configurable in plugin settings).
- **Sorting & manual refresh**: Sort tracked Rems in the right sidebar by title, word count, or character count, and refresh counts on demand.
- **Flashcard back text option**: Choose in settings whether to include flashcard answer (back) text in counts.

### Improved
- **Clearer UI & copy**: Replaced the confusing `"We lost count!"` button with **… → Stop tracking**, refreshed the right sidebar layout and dark mode styling, and updated plugin description and usage docs.
- **Accurate multilingual counting**: Fixed word and character counting for CJK (Chinese, Japanese, Korean) and Latin text, including hyphenated words and apostrophes.
- **Exclusive tracking scopes**: Switching a Rem between `/Word Count` and `/Word Count (Including Sub-Rems)` now cleanly replaces the previous scope instead of keeping both tags.
- **Property exclusion**: Sub-Rem counting skips powerup slots, property definitions, and Advanced Table property cells so other columns never pollute counts.
- **SDK upgrade**: Updated `@remnote/plugin-sdk` from `0.0.14` to `0.0.46`.

## 0.6.2

- Initial sidebar word and character counting with `#WordCount` and `#WordCountAll`.
