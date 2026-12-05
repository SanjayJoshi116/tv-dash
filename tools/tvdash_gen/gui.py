"""The generator's Tk window: search TMDB, pick a show, tick the seasons you've watched.

Threading rule: every network call runs in a worker thread; workers never touch Tk. Results come
back through `App._results` (a queue the Tk loop polls), so the window never freezes and all
widgets/dialogs stay on the main thread. `tools/test_series_search.py` drives `App` with a fake
HTTP layer and a temp CSV.
"""

import functools
import io
import os
import queue
import threading
import tkinter as tk
import traceback
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor, as_completed
from tkinter import filedialog, messagebox, ttk
from typing import Any

from .core import (
    FIELDNAMES,
    CsvStore,
    PartialSeason,
    TmdbClient,
    air_year,
    apply_refresh,
    candidate_label,
    fetch_all_details,
    fetch_seasons,
    first_runtime,
    missing_columns_note,
    parse_partial,
    read_credential,
    refresh_summary,
    refreshable_ids,
    row_id,
    save_seasons,
    saved_mark,
    saved_seasons,
    season_episode_count,
    season_ranges,
    tmdb_seasons,
)
from .importer import (
    Planned,
    detect_format,
    group_shows,
    import_summary,
    match_shows,
    parse_export,
    prepare_import,
    write_import,
)
from .theme import Palette, apply_palette, pick_palette

try:  # optional (pip install Pillow): TMDB posters are JPEG, which Tk can't decode on its own
    from PIL import Image, ImageTk
except ImportError:  # the preview then shows the overview only
    Image = ImageTk = None  # type: ignore[assignment, unused-ignore]  # unused where Pillow isn't installed

SAVED_COLUMN = "Saved"  # ✓ + seasons watched for a show already in the CSV (display only)
TABLE_COLUMNS = [*FIELDNAMES[:6], SAVED_COLUMN]  # shown in the search table (display only)
PLACEHOLDER = "—"  # table cell still loading / unknown (display only, never written to the CSV)

FONT_FAMILY = "TkDefaultFont"
FONT = (FONT_FAMILY, 12)
FONT_BOLD = (FONT_FAMILY, 12, "bold")
POSTER_SIZE = (92, 138)  # TMDB's w92 poster, 2:3
PREVIEW_WIDTH = 240


class App:
    POLL_MS = 30

    def __init__(self, root, client, store, dialogs=messagebox, palette: Palette | None = None, ask_file=None):
        """`dialogs`: anything with messagebox's showinfo / showwarning / showerror — tests record them.
        `palette`: the window's colors (default: dark / light from the OS setting, theme.pick_palette).
        `ask_file()`: the path of an export to import, '' when cancelled (default: a file dialog)."""
        self.root = root
        self.ask_file = ask_file or self._ask_export_file
        self.palette = palette or pick_palette()
        self.client = client
        self.store = store
        self.dialogs = dialogs
        self.query = ""  # last search that returned results — Next/Prev page through it
        self.current_page = 1  # page shown in the table (changed only after a successful fetch)
        self.total_pages = 1
        self.loading = False  # search + details load running — search/paging ignored until it ends
        self.saving = 0  # background save steps in flight — Save disabled meanwhile
        self.refresh_cancel: threading.Event | None = None  # set while "Refresh All" runs; set() = cancel
        self.refresh_progress = ""  # "12 / 40" while refreshing
        self.importing: str | None = None  # status line while an import matches / fetches
        self.tree: ttk.Treeview | None = None
        self._preview_id: str | None = None  # the result the preview pane shows / is loading
        self._preview_image: Any = None  # the poster's PhotoImage — Tk drops an image nobody references
        self._results: queue.Queue[tuple[Callable[[Any], None], Any]] = queue.Queue()
        self._pending = 0  # run_bg jobs whose on_done hasn't run yet (main thread only)
        self._polling = False
        self._build_ui()

    # --- worker plumbing -------------------------------------------------------------------

    def run_bg(self, work, on_done):
        """Run work() in a worker thread; on_done(result or exception) later on the main thread."""

        def target():
            try:
                result = work()
            except Exception as e:  # handed to on_done; never raised in the worker
                result = e
            self._results.put((finish, result))

        def finish(result):
            self._pending -= 1
            on_done(result)

        self._pending += 1
        threading.Thread(target=target, daemon=True).start()
        if not self._polling:  # polled only while work is in flight — no timer while idle
            self._polling = True
            self.root.after(self.POLL_MS, self._poll)

    def post(self, callback, *args):
        """From a worker inside a run_bg job: run callback(*args) on the main thread, in order.
        Only valid while that job is pending — that's what keeps the poll loop running."""
        self._results.put((lambda _: callback(*args), None))

    def _poll(self):
        try:
            while True:
                callback, result = self._results.get_nowait()
                try:
                    callback(result)
                except Exception as e:
                    # One bad callback must not stop the poll loop — and the user must hear about it
                    # (e.g. PermissionError: the CSV is open in Excel), not just a console traceback.
                    traceback.print_exc()
                    self._recover_from_error()
                    self.dialogs.showerror("Error", f"Something went wrong:\n{type(e).__name__}: {e}")
        except queue.Empty:
            pass
        if self._pending:
            self.root.after(self.POLL_MS, self._poll)
        else:
            self._polling = False

    def _recover_from_error(self):
        """After a failed callback: re-enable the UI unless other work is still in flight."""
        if not self._pending:
            self.loading = False
            self.saving = 0
            self.importing = None
            self.refresh_cancel = None
            self._refresh_status()

    # --- UI ---------------------------------------------------------------------------------

    def _build_ui(self):
        root = self.root
        root.title("TMDB TV Series Search")
        root.geometry("1100x660")
        root.minsize(800, 500)

        apply_palette(root, self.palette)  # before any widget: the option database covers them all
        style = ttk.Style(root)
        style.configure("Treeview", font=(FONT_FAMILY, 11), rowheight=28)
        style.configure("Treeview.Heading", font=(FONT_FAMILY, 11, "bold"))

        tk.Label(root, text="Enter TV Series Name:", font=FONT).pack(pady=(10, 2))
        self.entry = tk.Entry(root, width=45, font=(FONT_FAMILY, 13))
        self.entry.pack(ipady=5)
        # Keyboard flow: Enter searches, ↓ moves into the results (then ↑ / ↓, Enter opens the season panel)
        self.entry.bind("<Return>", lambda e: self.on_search_click())
        self.entry.bind("<Down>", lambda e: self.focus_results())

        self.search_button = tk.Button(root, text="Search", command=self.on_search_click, font=FONT)
        self.search_button.pack(pady=(6, 2))

        self.status_label = tk.Label(root, text="", fg=self.palette.muted, font=FONT)
        self.status_label.pack()

        body = tk.Frame(root)
        body.pack(fill=tk.BOTH, expand=True, padx=8, pady=(4, 0))
        # Preview of the selected result: poster thumbnail + name + overview (fixed width, right)
        preview = tk.Frame(body, width=PREVIEW_WIDTH)
        preview.pack(side=tk.RIGHT, fill=tk.Y, padx=(8, 0))
        preview.pack_propagate(False)
        poster_box = tk.Frame(preview, width=POSTER_SIZE[0], height=POSTER_SIZE[1], bg=self.palette.poster_bg)
        poster_box.pack(pady=(0, 6))
        poster_box.pack_propagate(False)
        self.preview_poster = tk.Label(
            poster_box, text="", bg=self.palette.poster_bg, fg=self.palette.muted, wraplength=POSTER_SIZE[0] - 8
        )
        self.preview_poster.pack(fill=tk.BOTH, expand=True)
        self.preview_name = tk.Label(preview, text="", font=FONT_BOLD, wraplength=PREVIEW_WIDTH, justify=tk.LEFT)
        self.preview_name.pack(anchor="w")
        self.preview_overview = tk.Label(
            preview,
            text="Select a result to see its poster and overview.",
            fg=self.palette.muted,
            font=(FONT_FAMILY, 11),
            wraplength=PREVIEW_WIDTH,
            justify=tk.LEFT,
        )
        self.preview_overview.pack(anchor="w", pady=(4, 0))

        self.table_frame = tk.Frame(body)
        self.table_frame.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)

        action_frame = tk.Frame(root)
        action_frame.pack(pady=4)
        self.save_button = tk.Button(action_frame, text="Save to CSV", command=self.on_save_click, font=FONT)
        self.save_button.pack(side=tk.LEFT, padx=8)
        self.refresh_button = tk.Button(action_frame, text="Refresh All", command=self.on_refresh_click, font=FONT)
        self.refresh_button.pack(side=tk.LEFT, padx=8)
        self.undo_button = tk.Button(action_frame, text="Undo Last Save", command=self.on_undo_click, font=FONT)
        self.undo_button.pack(side=tk.LEFT, padx=8)
        self.import_button = tk.Button(action_frame, text="Import History…", command=self.on_import_click, font=FONT)
        self.import_button.pack(side=tk.LEFT, padx=8)

        nav_frame = tk.Frame(root)
        nav_frame.pack(pady=(0, 8))
        self.prev_page_button = tk.Button(nav_frame, text="Previous Page", command=self.on_prev_page_click, font=FONT)
        self.prev_page_button.pack(side=tk.LEFT, padx=8)
        self.next_page_button = tk.Button(nav_frame, text="Next Page", command=self.on_next_page_click, font=FONT)
        self.next_page_button.pack(side=tk.LEFT, padx=8)

    def _refresh_status(self):
        refreshing = f"Refreshing {self.refresh_progress}..." if self.refresh_cancel else ""
        busy = "Loading..." if self.loading else "Saving..." if self.saving else self.importing or refreshing
        self.status_label.config(text=busy)
        self.import_button.config(state="disabled" if self.importing or self.saving else "normal")
        for btn in [self.search_button, self.next_page_button, self.prev_page_button]:
            btn.config(state="disabled" if self.loading else "normal")
        self.save_button.config(state="disabled" if self.saving else "normal")
        self.undo_button.config(state="disabled" if self.saving else "normal")
        cancelling = self.refresh_cancel is not None and self.refresh_cancel.is_set()
        self.refresh_button.config(
            text="Cancel Refresh" if self.refresh_cancel else "Refresh All", state="disabled" if cancelling else "normal"
        )

    def set_loading(self, state):
        self.loading = state
        self._refresh_status()

    def _change_saving(self, delta):
        self.saving += delta
        self._refresh_status()

    # --- search / paging --------------------------------------------------------------------
    # Handlers check `loading` first: a search started mid-load would race the running one for
    # the table. The page counter only moves once a fetch succeeds, so it always matches the table.

    def on_search_click(self):
        if self.loading:
            return
        name = self.entry.get().strip()
        if not name:
            self.dialogs.showwarning("Input Required", "Please enter a TV series name")
            return
        self.load_page(name, 1)

    def on_next_page_click(self):
        if self.loading:
            return
        if self.query and self.current_page < self.total_pages:
            self.load_page(self.query, self.current_page + 1)
        else:
            self.dialogs.showinfo("End of Results", "No more pages available.")

    def on_prev_page_click(self):
        if self.loading:
            return
        if self.query and self.current_page > 1:
            self.load_page(self.query, self.current_page - 1)
        else:
            self.dialogs.showinfo("Start of Results", "You are on the first page.")

    def load_page(self, name, page):
        self.set_loading(True)

        def done(result):
            if isinstance(result, Exception):
                self.set_loading(False)
                self.dialogs.showerror("Connection Error", f"Failed to fetch data from TMDB:\n{result}")
                return
            results, total_pages = result
            if not results:
                self.set_loading(False)
                self.dialogs.showinfo("No Results", "No TV series found for the given name")
                return
            self.query, self.current_page, self.total_pages = name, page, total_pages
            self._show_results(results)

        self.run_bg(lambda: self.client.search(name, page), done)

    def _show_results(self, results):
        for widget in self.table_frame.winfo_children():
            widget.destroy()
        tree = ttk.Treeview(self.table_frame, columns=TABLE_COLUMNS, show="headings")
        self.tree = tree
        sort_reverse: dict[str, bool] = {}

        def sort_column(col: str) -> None:
            rows = [(tree.set(iid, col), iid) for iid in tree.get_children("")]
            try:
                rows.sort(key=lambda x: float(x[0].replace(PLACEHOLDER, "0")), reverse=sort_reverse.get(col, False))
            except ValueError:
                rows.sort(key=lambda x: x[0].lower(), reverse=sort_reverse.get(col, False))
            for i, (_, iid) in enumerate(rows):
                tree.move(iid, "", i)
            sort_reverse[col] = not sort_reverse.get(col, False)

        for col in TABLE_COLUMNS:
            tree.heading(col, text=col, command=functools.partial(sort_column, col))
            tree.column(col, width=150, anchor="center")

        saved_rows = {row_id(row): row for row in self.store.load()[1]}
        item_map = {}
        for tv in results:
            tv_id = tv.get("id")
            if tv_id is None:
                continue
            year = air_year(tv) or PLACEHOLDER
            item_map[str(tv_id)] = tree.insert(
                "",
                "end",
                values=(
                    tv_id,
                    tv.get("name") or PLACEHOLDER,
                    tv.get("original_language") or PLACEHOLDER,
                    PLACEHOLDER,
                    PLACEHOLDER,
                    year,
                    saved_mark(saved_rows.get(str(tv_id))),
                ),
            )
        tree.pack(fill=tk.BOTH, expand=True)
        tree.bind("<<TreeviewSelect>>", lambda e: self.show_preview())
        tree.bind("<Return>", lambda e: self.on_save_click())
        tree.bind("<KP_Enter>", lambda e: self.on_save_click())
        self._clear_preview()

        def fill_row(iid, details):
            if tree.winfo_exists() and tree.exists(iid):
                runtime = first_runtime(details)
                tree.set(iid, "Seasons", details.get("number_of_seasons") or PLACEHOLDER)
                tree.set(iid, "Episode Runtime", PLACEHOLDER if runtime is None else runtime)

        def fill_table_details():  # worker: rows filled via post(), failures counted
            failed = 0
            with ThreadPoolExecutor(max_workers=6) as executor:
                futures = {executor.submit(self.client.details, tid): iid for tid, iid in item_map.items()}
                for future in as_completed(futures):
                    try:
                        details = future.result()
                    except Exception:
                        failed += 1
                        continue
                    self.post(fill_row, futures[future], details)
            return failed

        def done(failed):
            self.set_loading(False)
            if isinstance(failed, Exception):
                self.dialogs.showerror("Error", f"Failed to fetch show details:\n{failed}")
            elif failed:
                self.dialogs.showerror("Error", f"Failed to fetch details for {failed} show(s). They are fetched again on save.")

        self.run_bg(fill_table_details, done)

    def focus_results(self):
        """↓ from the search box: into the table, the first row selected when nothing is."""
        tree = self.tree
        if tree is None or not tree.winfo_exists():
            return
        items = tree.get_children()
        if not items:
            return
        tree.focus_set()
        if not tree.selection():
            tree.selection_set(items[0])
            tree.focus(items[0])
            tree.see(items[0])

    # --- preview ----------------------------------------------------------------------------
    # The selected result's details come from the client (usually cached by the table fill); its
    # poster is fetched and decoded in the worker, turned into a PhotoImage on the main thread.
    # A result superseded by a newer selection is dropped when it arrives.

    def _clear_preview(self, text="Select a result to see its poster and overview."):
        self._preview_id = None
        self._preview_image = None
        self.preview_poster.config(image="", text="")
        self.preview_name.config(text="")
        self.preview_overview.config(text=text)

    def show_preview(self):
        tree = self.tree
        selection = tree.selection() if tree is not None else ()
        if tree is None or len(selection) != 1:
            self._clear_preview()
            return
        tv_id = str(tree.item(selection[0], "values")[0])
        if tv_id == self._preview_id:
            return
        self._clear_preview("Loading...")
        self._preview_id = tv_id
        self.preview_name.config(text=tree.set(selection[0], "Name"))

        def work():
            details = self.client.details(tv_id)
            path = details.get("poster_path")
            if not path:
                return details, None, "No poster"
            if Image is None:
                return details, None, "Install Pillow for posters"
            try:
                image = Image.open(io.BytesIO(self.client.poster(path)))
                image.thumbnail(POSTER_SIZE)
                image.load()
            except Exception:  # a failed or unreadable poster: the overview still shows
                return details, None, "No poster"
            return details, image, ""

        def done(result):
            if self._preview_id != tv_id:
                return  # another result was selected meanwhile
            if isinstance(result, Exception):
                self.preview_overview.config(text="Could not load the details.")
                return
            details, image, poster_text = result
            self.preview_name.config(text=details.get("name") or self.preview_name.cget("text"))
            self.preview_overview.config(text=(details.get("overview") or "").strip() or "No overview.")
            if image is not None and ImageTk is not None:
                self._preview_image = ImageTk.PhotoImage(image, master=self.root)
                self.preview_poster.config(image=self._preview_image, text="")
            else:
                self.preview_poster.config(image="", text=poster_text)

        self.run_bg(work, done)

    # --- save -------------------------------------------------------------------------------

    def on_save_click(self):
        if self.saving:
            return
        if not self.tree:
            self.dialogs.showwarning("Selection Required", "Please select a TV series from the list")
            return
        children = self.tree.get_children()
        selected = children if len(children) == 1 else self.tree.selection()
        if not selected:
            self.dialogs.showwarning("Selection Required", "Please select a TV series from the list")
            return
        for item in selected:
            self._begin_save(str(self.tree.item(item, "values")[0]))

    def _begin_save(self, tv_id):
        self._change_saving(+1)

        def done(details):  # cached from the table fetch when it succeeded
            self._change_saving(-1)
            if isinstance(details, Exception):
                self.dialogs.showerror("Error", f"Failed to fetch details:\n{details}")
                return
            row = self.store.get(tv_id)
            self.show_season_panel(
                details,
                saved_seasons(row),
                functools.partial(self._save_seasons, tv_id, details),
                in_progress=parse_partial((row or {}).get("Partial Season")),
            )

        self.run_bg(lambda: self.client.details(tv_id), done)

    def _save_seasons(self, tv_id, details, selected_seasons, keep_position=False, partial=None, clear_partial=False):
        """`keep_position`: update a saved row where it is instead of moving it to the end (watch order).
        `partial`: the season in progress to record (PartialSeason); `clear_partial`: none any more."""
        if not selected_seasons and partial is None and not clear_partial:
            self.dialogs.showinfo("No Selection", "No new seasons were selected.")
            return
        self._change_saving(+1)
        # Seasons fetched only for the in-progress math (its first N episodes' runtime): the new one,
        # and the saved one it replaces
        saved = parse_partial((self.store.get(tv_id) or {}).get("Partial Season"))
        extra = {p.season for p in (partial, saved if (partial or clear_partial) else None) if p is not None}
        to_fetch = sorted(set(selected_seasons) | extra)

        def done(result):
            self._change_saving(-1)
            if isinstance(result, Exception):
                self.dialogs.showerror("Error", f"Saving failed:\n{result}")
                return
            episodes, errors = result
            failed = sorted(errors)
            reason = f"\n\n{errors[failed[0]]}" if failed else ""
            progress = partial if partial is None or partial.season not in errors else None  # can't count it
            clear = clear_partial
            if saved is not None and saved.season in errors and (partial or clear_partial):
                # The saved one's exact runtime can't be taken back without its season: keep it
                progress, clear = None, False
            full = [sn for sn in selected_seasons if sn in episodes]
            if not full and progress is None and not clear:
                self.dialogs.showwarning("Not Saved", f"Could not fetch season(s) {failed}. Nothing was saved.{reason}")
                return
            fail_note = f"\nSeason(s) {failed} failed to fetch and were not saved.{reason}" if failed else ""
            if (partial or clear_partial) and progress is None and not clear:
                fail_note += "\nThe season in progress was not changed."
            outcome = save_seasons(
                self.store,
                tv_id,
                details,
                episodes,
                keep_position,
                full=full,
                partial=progress,
                clear_partial=clear,
            )
            self._update_saved_mark(tv_id)
            now = outcome.partial
            progress_note = ""
            if outcome.partial_changed:
                progress_note = " No season in progress." if now is None else f" Season {now.season}: {now.episodes} in progress."
            if outcome.kind == "unchanged":
                self.dialogs.showinfo(
                    "Already Saved", f"Season(s) {sorted(full)} are already in the CSV. Nothing changed.{fail_note}"
                )
            elif outcome.kind == "updated":
                added = f"Season(s) {outcome.seasons} added." if outcome.seasons else "Progress saved."
                self.dialogs.showinfo("Updated", f"{added}{progress_note} CSV updated.{fail_note}")
            else:
                if outcome.missing_columns:
                    self.dialogs.showwarning(
                        "CSV Columns",
                        missing_columns_note(outcome.missing_columns) + "\nThose values are not saved for this show.",
                    )
                if failed:
                    self.dialogs.showwarning("Partly Saved", f"TV series saved to CSV file.{fail_note}")
                else:
                    self.dialogs.showinfo("Success", "TV series details saved to CSV file")

        # worker, parallel; a failed season is skipped, never recorded as 0 episodes
        self.run_bg(lambda: fetch_seasons(self.client, tv_id, to_fetch), done)

    # --- bulk refresh -----------------------------------------------------------------------
    # Fetches run in a worker (pool of 6, progress via post); the CSV is written once, on the main
    # thread, after every fetch — only TMDB columns, never watched columns or row order. Cancel
    # stops new fetches and writes nothing.

    def on_refresh_click(self):
        if self.refresh_cancel is not None:
            self.refresh_cancel.set()
            self._refresh_status()
            return
        tv_ids = refreshable_ids(self.store.load()[1])
        if not tv_ids:
            self.dialogs.showinfo("Nothing to Refresh", "tv_series.csv has no shows yet.")
            return
        cancel = threading.Event()
        self.refresh_cancel = cancel
        self.refresh_progress = f"0 / {len(tv_ids)}"
        self._refresh_status()

        def set_progress(done, total):
            if self.refresh_cancel is cancel:
                self.refresh_progress = f"{done} / {total}"
                self._refresh_status()

        def done(result):
            self.refresh_cancel = None
            self.refresh_progress = ""
            self._refresh_status()
            if isinstance(result, Exception):
                self.dialogs.showerror("Refresh Failed", f"Refreshing failed:\n{result}")
            elif result is None:
                self.dialogs.showinfo("Refresh Cancelled", "Nothing was changed.")
            else:
                outcome = apply_refresh(self.store, *result)
                notify = self.dialogs.showwarning if outcome.failed else self.dialogs.showinfo
                notify("Refresh Complete", refresh_summary(outcome))

        self.run_bg(
            lambda: fetch_all_details(self.client, tv_ids, lambda d, t: self.post(set_progress, d, t), cancel.is_set), done
        )

    # --- import -----------------------------------------------------------------------------
    # File → parse (main thread, small) → match (worker, TMDB search) → review dialog → fetch the
    # chosen shows (worker) → write them in one batch on the main thread (one backup: Undo Last
    # Save takes back the whole import). Nothing is written before the review is confirmed.

    def _ask_export_file(self):
        return filedialog.askopenfilename(
            parent=self.root,
            title="Import viewing history",
            filetypes=[("Exports", "*.csv *.json"), ("All files", "*.*")],
        )

    def on_import_click(self):
        if self.importing or self.saving:
            return
        path = self.ask_file()
        if not path:
            return
        try:
            with open(path, encoding="utf-8-sig") as file:
                text = file.read()
            fmt = detect_format(text)
            parsed = parse_export(fmt, text)
        except (OSError, UnicodeDecodeError, ValueError) as e:
            self.dialogs.showerror("Import", f"Could not read {os.path.basename(path)}:\n{e}")
            return
        shows = group_shows(parsed.events)
        if not shows:
            self.dialogs.showinfo("Import", "No TV episodes found in that file. Nothing was written.")
            return
        self._set_importing(f"Matching 0 / {len(shows)}...")

        def progress(done, total):
            self._set_importing(f"Matching {done} / {total}...")

        def done(plan):
            self._set_importing(None)
            if isinstance(plan, Exception):
                self.dialogs.showerror("Import", f"Matching failed:\n{plan}")
                return
            self.show_import_review(plan, fmt, parsed.problems)

        self.run_bg(lambda: match_shows(self.client, shows, lambda d, t: self.post(progress, d, t)), done)

    def _set_importing(self, status):
        self.importing = status
        self._refresh_status()

    def show_import_review(self, plan: list[Planned], fmt: str, problems: list[str]):
        """Every show with its match; a show that needs review gets one picked (or stays skipped)
        through the box under the list. Import writes the chosen ones; Cancel writes nothing."""
        popup = tk.Toplevel(self.root)
        popup.title("Import Viewing History")
        popup.geometry("760x460")
        popup.grab_set()
        certain = sum(p.status == "certain" for p in plan)
        note = f" · {len(problems)} line(s) of the file skipped" if problems else ""
        tk.Label(
            popup,
            text=f"{fmt.title()} export: {len(plan)} show(s), oldest watched first — {certain} matched{note}",
            font=FONT,
        ).pack(pady=(10, 4), padx=10, anchor="w")

        tree = ttk.Treeview(popup, columns=("Show", "Seasons", "Match"), show="headings", selectmode="browse")
        for col, width in (("Show", 260), ("Seasons", 120), ("Match", 340)):
            tree.heading(col, text=col)
            tree.column(col, width=width, anchor="w")
        tree.pack(fill=tk.BOTH, expand=True, padx=10)

        def match_text(p: Planned) -> str:
            if p.tv_id is None:
                return "No match — skipped" if p.status == "unmatched" else "Needs review — skipped (pick below)"
            return candidate_label(p.picked) if p.picked else f"TMDB ID {p.tv_id}"

        iids = {}
        for p in plan:
            iids[tree.insert("", "end", values=(p.label, season_ranges(p.show.seasons), match_text(p)))] = p

        choice_frame = tk.Frame(popup)
        choice_frame.pack(fill="x", padx=10, pady=(6, 0))
        tk.Label(choice_frame, text="Match for the selected show:", font=FONT).pack(side=tk.LEFT)
        choice = ttk.Combobox(choice_frame, state="disabled", width=60, font=FONT)
        choice.pack(side=tk.LEFT, padx=6)
        skip_label = "Skip this show"

        def selected() -> tuple[str, Planned] | None:
            sel = tree.selection()
            return (sel[0], iids[sel[0]]) if sel else None

        def on_select(_event=None):
            current = selected()
            if current is None or not current[1].candidates:
                choice.set("")
                choice.config(state="disabled", values=[])
                return
            p = current[1]
            labels = [candidate_label(c) for c in p.candidates] + [skip_label]
            choice.config(state="readonly", values=labels)
            choice.set(candidate_label(p.picked) if p.picked else skip_label)

        def on_choice(_event=None):
            current = selected()
            if current is None:
                return
            iid, p = current
            labels = list(choice.cget("values"))
            index = labels.index(choice.get()) if choice.get() in labels else len(labels) - 1
            if index < len(p.candidates):
                p.choose(p.candidates[index]["id"])
            else:
                p.skip()
            tree.set(iid, "Match", match_text(p))
            update_button()

        tree.bind("<<TreeviewSelect>>", on_select)
        choice.bind("<<ComboboxSelected>>", on_choice)

        buttons = tk.Frame(popup)
        buttons.pack(pady=10)
        import_button = tk.Button(buttons, font=FONT)
        import_button.pack(side=tk.LEFT, padx=8)
        tk.Button(buttons, text="Cancel", command=popup.destroy, font=FONT).pack(side=tk.LEFT, padx=8)

        def update_button():
            count = sum(p.tv_id is not None for p in plan)
            import_button.config(text=f"Import {count} show(s)", state="normal" if count else "disabled")

        def on_import():
            popup.destroy()
            self._run_import(plan)

        import_button.config(command=on_import)
        update_button()
        popup.bind("<Escape>", lambda e: popup.destroy())
        # test:gen drives these
        popup.import_tree = tree  # type: ignore[attr-defined]
        popup.import_choice = choice  # type: ignore[attr-defined]
        popup.import_button = import_button  # type: ignore[attr-defined]
        popup.import_plan = plan  # type: ignore[attr-defined]
        tree.focus_set()
        if iids:
            first = next(iter(iids))
            tree.selection_set(first)
            tree.focus(first)

    def _run_import(self, plan: list[Planned]):
        self._set_importing("Importing...")

        def done(prepared):
            self._set_importing(None)
            if isinstance(prepared, Exception):
                self.dialogs.showerror("Import", f"Import failed; nothing was written:\n{prepared}")
                return
            result = write_import(self.store, prepared, plan)
            self._update_saved_mark()
            notify = self.dialogs.showwarning if result.failed else self.dialogs.showinfo
            notify("Import Complete", import_summary(result) + "\nUndo Last Save takes back the whole import.")

        self.run_bg(lambda: prepare_import(self.client, plan), done)

    # --- undo -------------------------------------------------------------------------------
    # Every write backs up the previous file (CsvStore.backup); undo restores the newest backup
    # after backing up the current file, so pressing it again brings back what was replaced.

    def on_undo_click(self):
        if self.saving:
            return
        try:
            restored = self.store.undo()
        except OSError as e:  # e.g. the CSV is open in Excel; the file is unchanged
            self.dialogs.showerror("Undo Failed", f"Could not undo the last save:\n{type(e).__name__}: {e}")
            return
        if restored is None:
            self.dialogs.showinfo("Nothing to Undo", "There is no backup of tv_series.csv yet.")
            return
        self._update_saved_mark()
        self.dialogs.showinfo(
            "Save Undone",
            f"tv_series.csv is back to {os.path.basename(restored)} (the file before the last save).\n"
            "Undo again to bring back what was replaced.",
        )

    def _update_saved_mark(self, tv_id=None):
        """Refresh the "Saved" cell of one result row (`tv_id`) or of every row (None: after an undo)
        from the CSV — no new search, no table rebuild."""
        tree = self.tree
        if tree is None or not tree.winfo_exists():
            return
        rows = {row_id(row): row for row in self.store.load()[1]}
        for iid in tree.get_children():
            item_id = str(tree.item(iid, "values")[0])
            if tv_id is None or item_id == str(tv_id):
                tree.set(iid, SAVED_COLUMN, saved_mark(rows.get(item_id)))

    def show_season_panel(self, details, already_saved, on_confirm, in_progress=None):
        """`details`: the show's TMDB details. `on_confirm(selected, keep_position, partial, clear_partial)`;
        `in_progress`: the saved season in progress (PartialSeason), preselected."""
        real_seasons = tmdb_seasons(details)
        if all(sn in already_saved for sn in real_seasons):
            self.dialogs.showinfo("All Seasons Saved", "All seasons for this series are already saved.")
            return

        popup = tk.Toplevel(self.root)
        popup.title("Select Seasons Watched")
        popup.resizable(False, False)
        popup.grab_set()

        tk.Label(popup, text="Seasons Watched", font=FONT_BOLD).pack(pady=(10, 4))
        ttk.Separator(popup, orient="horizontal").pack(fill="x", padx=6, pady=(0, 6))

        vars_: dict[int, tk.BooleanVar] = {}  # new (selectable) seasons only: sn -> var
        saved_vars: list[tk.BooleanVar] = []  # disabled, pre-checked vars for saved seasons
        select_all_var = tk.BooleanVar(master=popup)
        season_boxes: list[tk.Checkbutton] = []  # the selectable ones, in order (keyboard focus)

        def toggle_select_all():
            for var in vars_.values():
                var.set(select_all_var.get())

        tk.Checkbutton(
            popup, text="Select All", variable=select_all_var, command=toggle_select_all, anchor="w", font=FONT_BOLD
        ).pack(fill="x", padx=10, pady=(0, 4))
        ttk.Separator(popup, orient="horizontal").pack(fill="x", padx=6, pady=(0, 4))

        counts = {sn: season_episode_count(details, sn) for sn in real_seasons}
        for sn in real_seasons:
            ep_count = counts[sn] or 0
            saved = sn in already_saved
            var = tk.BooleanVar(master=popup, value=saved)
            saved_look: dict[str, Any] = {"state": "disabled"} if saved else {}
            box = tk.Checkbutton(
                popup,
                text=f"Season {sn}  ({ep_count} eps)  [saved]" if saved else f"Season {sn}  ({ep_count} episodes)",
                variable=var,
                anchor="w",
                font=FONT,
                **saved_look,
            )
            box.pack(fill="x", padx=12)
            if saved:
                saved_vars.append(var)
            else:
                vars_[sn] = var
                season_boxes.append(box)
        popup.saved_vars = saved_vars  # type: ignore[attr-defined]  # outlive this method — a freed BooleanVar unchecks its box

        # The one season in progress (Partial Season, 0.4.183): any season not fully watched, with the
        # episodes watched of it (1 … its count − 1). Ticking that season above as watched clears it.
        open_seasons = [sn for sn in real_seasons if sn not in already_saved]
        none_label = "None"
        labels = [none_label] + [f"Season {sn}" for sn in open_seasons]
        ttk.Separator(popup, orient="horizontal").pack(fill="x", padx=6, pady=(6, 0))
        progress_frame = tk.Frame(popup)
        progress_frame.pack(fill="x", padx=10, pady=(4, 0))
        tk.Label(progress_frame, text="In progress:", font=FONT).pack(side=tk.LEFT)
        season_box = ttk.Combobox(progress_frame, values=labels, state="readonly", width=10, font=FONT)
        season_box.pack(side=tk.LEFT, padx=4)
        episodes_box = tk.Spinbox(progress_frame, from_=1, to=999, width=4, font=FONT)
        episodes_box.pack(side=tk.LEFT, padx=4)
        tk.Label(progress_frame, text="episodes watched", font=FONT).pack(side=tk.LEFT)
        saved_progress = in_progress if in_progress is not None and in_progress.season in open_seasons else None
        season_box.set(f"Season {saved_progress.season}" if saved_progress else none_label)
        episodes_box.delete(0, tk.END)
        episodes_box.insert(0, str(saved_progress.episodes if saved_progress else 1))
        popup.progress_season = season_box  # type: ignore[attr-defined]  # test:gen drives these two
        popup.progress_episodes = episodes_box  # type: ignore[attr-defined]

        # Per save, off by default: a saved show moves to the end of the CSV (just watched) unless kept
        keep_var = tk.BooleanVar(master=popup)
        if already_saved:
            ttk.Separator(popup, orient="horizontal").pack(fill="x", padx=6, pady=(6, 0))
            tk.Checkbutton(
                popup, text="Keep position (don't move to Recently Watched)", variable=keep_var, anchor="w", font=FONT
            ).pack(fill="x", padx=10, pady=(4, 0))

        def chosen_progress():
            """(PartialSeason or None, clear) from the two inputs, or None when they're invalid (warned)."""
            label = season_box.get()
            if label == none_label:
                return None, saved_progress is not None  # None picked over a saved one: clear it
            sn = int(label.split()[1])
            count = counts.get(sn)
            try:
                watched = int(episodes_box.get())
            except ValueError:
                watched = 0
            progress = PartialSeason(sn, watched, count)
            if not progress.valid:
                limit = f"1 to {count - 1}" if count and count > 1 else "at least 1"
                self.dialogs.showwarning("Episodes In Progress", f"Season {sn}: episodes watched must be {limit}.", parent=popup)
                return None
            return progress, False

        def on_confirm_click():
            progress = chosen_progress()
            if progress is None:
                return  # the panel stays open to fix the number
            selected = [sn for sn, var in vars_.items() if var.get()]
            keep_position = keep_var.get()
            popup.destroy()
            self._refocus_results()
            on_confirm(selected, keep_position, *progress)

        def on_cancel():
            popup.destroy()
            self._refocus_results()

        tk.Button(popup, text="Confirm", command=on_confirm_click, font=FONT).pack(pady=12)
        # Keyboard: Tab / Shift+Tab move, Space toggles the focused season (Tk's own Checkbutton
        # binding), Enter confirms, Escape closes without saving
        popup.bind("<Return>", lambda e: on_confirm_click())
        popup.bind("<KP_Enter>", lambda e: on_confirm_click())
        popup.bind("<Escape>", lambda e: on_cancel())
        popup.protocol("WM_DELETE_WINDOW", on_cancel)
        (season_boxes[0] if season_boxes else season_box).focus_set()

    def _refocus_results(self):
        if self.tree is not None and self.tree.winfo_exists():
            self.tree.focus_set()


def main() -> None:
    root = tk.Tk()
    App(root, TmdbClient(read_credential(os.environ)), CsvStore())
    root.mainloop()
