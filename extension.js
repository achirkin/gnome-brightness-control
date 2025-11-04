import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const BrightnessControlIface = `
<node>
  <interface name="org.gnome.Shell.Extensions.BrightnessControl">
    <method name="SetBrightness">
      <arg type="d" direction="in" name="value"/>
    </method>
    <method name="GetBrightness">
      <arg type="d" direction="out" name="value"/>
    </method>
  </interface>
</node>`;

export default class Extension {
    constructor(metadata) {
        this._metadata = metadata;
    }

    _ensureSchemaCompiled() {
        const schemaDir = GLib.build_filenamev([this._metadata.path, 'schemas']);
        const compiledFile = GLib.build_filenamev([schemaDir, 'gschemas.compiled']);
        
        if (GLib.file_test(compiledFile, GLib.FileTest.EXISTS)) {
            return; // Already compiled
        }
        
        try {
            GLib.spawn_command_line_sync(`glib-compile-schemas ${schemaDir}`);
        } catch (e) {
            logError(e, '[Brightness Control] Failed to compile schema');
        }
    }

    _initSettings() {
        const schemaDir = Gio.File.new_for_path(
            GLib.build_filenamev([this._metadata.path, 'schemas'])
        );
        const schemaSource = Gio.SettingsSchemaSource.new_from_directory(
            schemaDir.get_path(),
            Gio.SettingsSchemaSource.get_default(),
            false
        );
        const schema = schemaSource.lookup('org.gnome.shell.extensions.brightness-control', false);
        this._settings = new Gio.Settings({
            settings_schema: schema,
            path: '/org/gnome/shell/extensions/brightness-control/'
        });
    }

    enable() {
        // Auto-compile schema on first run
        this._ensureSchemaCompiled();

        // Initialize GSettings
        this._initSettings();

        // Restore saved brightness
        const saved = this._settings.get_double('saved-brightness');
        Main.brightnessManager.globalScale.value = saved;

        // Monitor changes and auto-save
        try {
            this._signalId = Main.brightnessManager.globalScale.connect('notify::value', () => {
                this._settings.set_double('saved-brightness', Main.brightnessManager.globalScale.value);
            });
        } catch (e) {
            // Signal monitoring not available, will save manually
            this._signalId = null;
        }

        // Export D-Bus interface
        const extension = this;
        this._dbus = Gio.DBusExportedObject.wrapJSObject(BrightnessControlIface, {
            SetBrightness(value) {
                Main.brightnessManager.globalScale.value = value;
            },
            GetBrightness() {
                return Main.brightnessManager.globalScale.value;
            }
        });

        this._dbus.export(Gio.DBus.session, '/org/gnome/Shell/Extensions/BrightnessControl');
    }

    disable() {
        if (this._signalId) {
            Main.brightnessManager.globalScale.disconnect(this._signalId);
            this._signalId = null;
        }
        
        this._settings = null;
        
        if (this._dbus) {
            this._dbus.unexport();
            this._dbus = null;
        }
    }
}
