"""The window's look: a dark or light palette, picked from the OS setting, applied to Tk + ttk.

Colors are copied once from the dashboard's Default Dark / Default Light themes (src/themes.ts) —
no runtime link to the app. `TVDASH_GEN_THEME=dark|light` overrides the OS setting (screenshots).
"""

import os
import subprocess
import sys
import tkinter as tk
from collections.abc import Mapping
from dataclasses import dataclass
from tkinter import ttk

THEME_ENV = "TVDASH_GEN_THEME"


@dataclass(frozen=True)
class Palette:
    name: str
    bg: str  # window background (contentBg)
    surface: str  # buttons, entries, table, headings (headerBg)
    fg: str  # text
    muted: str  # status line, saved / disabled entries
    border: str
    accent: str  # selection (token.colorPrimary)
    on_accent: str  # text on the selection
    poster_bg: str  # poster placeholder (posterFallbackBg)


DARK = Palette(
    name="dark",
    bg="#0a0a0a",
    surface="#141414",
    fg="#e6e6e6",
    muted="#8c8c8c",
    border="#2a2a2a",
    accent="#6366f1",
    on_accent="#ffffff",
    poster_bg="#1a1a2e",
)
LIGHT = Palette(
    name="light",
    bg="#f5f5f7",
    surface="#ffffff",
    fg="#1a1a1a",
    muted="#595959",
    border="#d9d9d9",
    accent="#4f46e5",
    on_accent="#ffffff",
    poster_bg="#e8e8ed",
)


def os_prefers_dark() -> bool:
    """The OS's app dark mode: Windows (AppsUseLightTheme = 0), macOS (AppleInterfaceStyle = Dark),
    elsewhere a GTK theme named *dark*. Light when it can't be read."""
    try:
        if sys.platform == "win32":
            import winreg

            key = r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize"
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, key) as handle:
                return winreg.QueryValueEx(handle, "AppsUseLightTheme")[0] == 0
        if sys.platform == "darwin":
            out = subprocess.run(
                ["defaults", "read", "-g", "AppleInterfaceStyle"], capture_output=True, text=True, timeout=2, check=False
            )
            return out.stdout.strip().lower() == "dark"
        return "dark" in os.environ.get("GTK_THEME", "").lower()
    except (OSError, subprocess.SubprocessError):
        return False


def pick_palette(environ: Mapping[str, str] | None = None) -> Palette:
    """`TVDASH_GEN_THEME` (dark / light) if set, else the OS setting."""
    choice = (os.environ if environ is None else environ).get(THEME_ENV, "").strip().lower()
    if choice in ("dark", "light"):
        return DARK if choice == "dark" else LIGHT
    return DARK if os_prefers_dark() else LIGHT


def apply_palette(root: tk.Tk, p: Palette) -> None:
    """Before any widget is built: Tk's option database covers every tk widget made later (popups
    too); ttk widgets (table, combobox, separators) get the `clam` theme recolored."""
    root.configure(bg=p.bg)
    options = {
        "*Background": p.bg,
        "*Foreground": p.fg,
        "*activeBackground": p.border,
        "*activeForeground": p.fg,
        "*disabledForeground": p.muted,
        "*highlightBackground": p.bg,
        "*highlightColor": p.accent,
        "*selectBackground": p.accent,
        "*selectForeground": p.on_accent,
        "*Button.Background": p.surface,
        "*Entry.Background": p.surface,
        "*Entry.insertBackground": p.fg,
        "*Spinbox.Background": p.surface,
        "*Spinbox.insertBackground": p.fg,
        "*Spinbox.buttonBackground": p.surface,
        "*Checkbutton.selectColor": p.surface,  # the box behind the tick
        "*TCombobox*Listbox.Background": p.surface,
        "*TCombobox*Listbox.Foreground": p.fg,
    }
    for pattern, value in options.items():
        root.option_add(pattern, value)

    style = ttk.Style(root)
    style.theme_use("clam")
    style.configure(".", background=p.bg, foreground=p.fg, bordercolor=p.border, lightcolor=p.bg, darkcolor=p.bg)
    style.configure("Treeview", background=p.surface, fieldbackground=p.surface, foreground=p.fg)
    style.map("Treeview", background=[("selected", p.accent)], foreground=[("selected", p.on_accent)])
    style.configure("Treeview.Heading", background=p.bg, foreground=p.fg, relief="flat")
    style.map("Treeview.Heading", background=[("active", p.border)])
    style.configure("TSeparator", background=p.border)
    style.configure("TCombobox", fieldbackground=p.surface, background=p.surface, foreground=p.fg, arrowcolor=p.fg)
    style.map(
        "TCombobox",
        fieldbackground=[("readonly", p.surface)],
        foreground=[("readonly", p.fg)],
        selectbackground=[("readonly", p.surface)],
        selectforeground=[("readonly", p.fg)],
    )
    style.configure("Vertical.TScrollbar", background=p.surface, troughcolor=p.bg, arrowcolor=p.fg)
