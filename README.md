# Brightness Control GNOME Shell Extension

## The Problem

GNOME 49 brightness manager doesn't persist brightness values across sessions. Every time you restart, brightness resets to 100%.

## The Solution

This extension automatically saves and restores brightness values and provides a D-Bus interface for external control.

## Usage

### Set Brightness via D-Bus

```bash
gdbus call --session --dest org.gnome.Shell \
  --object-path /org/gnome/Shell/Extensions/BrightnessControl \
  --method org.gnome.Shell.Extensions.BrightnessControl.SetBrightness 0.7
```

Value range: `0.0` to `1.0`

### Get Brightness via D-Bus

```bash
gdbus call --session --dest org.gnome.Shell \
  --object-path /org/gnome/Shell/Extensions/BrightnessControl \
  --method org.gnome.Shell.Extensions.BrightnessControl.GetBrightness
```

### View Saved Value via GSettings

```bash
dconf read /org/gnome/shell/extensions/brightness-control/saved-brightness
```

## How It Works

- On enable: loads and applies saved brightness
- On change: automatically saves to GSettings via signal monitoring
- On next session: brightness is restored automatically

## Installation

### From Source

```bash
git clone https://github.com/achirkin/gnome-brightness-control.git
cp -r gnome-brightness-control ~/.local/share/gnome-shell/extensions/brightness-control@achirkin.noreply.users.github.com
# <<<restart the gnome session or reload extensions>>>
gnome-extensions enable brightness-control@achirkin.noreply.users.github.com
```
