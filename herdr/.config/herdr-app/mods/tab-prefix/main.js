import { View } from "gpui-kit";
import { agents, closeOverlay, focused, hc, nextCommand, panes, props, run, setShared, spaces, terminals, theme } from "herdr";
import { FADE_MS, tabList } from "./style.js";

const bindings = {
  ",": ["tab.rename"],
  c: ["tab.new"],
  "|": ["pane.split", { direction: "right" }],
  "-": ["pane.split", { direction: "down" }],
  X: ["pane.close"],
  Q: ["space.close"],
  z: ["pane.zoom"],
  n: ["tab.next"],
  p: ["tab.prev"],
  w: ["mod.open", { name: "picker" }],
  left: ["pane.go", { direction: "left" }],
  right: ["pane.go", { direction: "right" }],
  up: ["pane.go", { direction: "up" }],
  down: ["pane.go", { direction: "down" }],
  H: ["pane.resize", { direction: "left", px: 5 }, true],
  J: ["pane.resize", { direction: "down", px: 5 }, true],
  K: ["pane.resize", { direction: "up", px: 5 }, true],
  L: ["pane.resize", { direction: "right", px: 5 }, true],
  tab: ["space.next", {}, true],
  "shift-tab": ["space.prev", {}, true],
};

export default class TabPrefix extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.visible = false;
    this.closing = false;
    this.repeat = 0;
    const origin = focused();
    this.origin = panes().some(p => p.pane === origin?.pane && p.mod === "sekai") ? { pane: origin.pane, tab: origin.tab } : null;
    this.restoreOrigin = true;
    cx.spawn(async (cx) => {
      for (;;) {
        const command = await nextCommand();
        if (command === "send-prefix" && !this.closing) {
          const terminal = focused()?.terminal;
          this.restoreOrigin = false;
          this.dismiss(cx);
          if (terminal) await hc(["keys", terminal, "ctrl+space"]);
        }
      }
    });
    cx.timer.after(32, (cx) => {
      if (!this.closing) {
        this.visible = true;
        cx.notify();
      }
    });
  }

  render() {
    const space = spaces().find((item) => item.active);
    const tabs = (space?.tabs ?? []).filter((tab) => !tab.settled);
    const all = terminals().filter((terminal) => terminal.state === "live");
    const listed = typeof agents === "function" ? agents() : panes().filter((pane) => pane.terminal && pane.status && tabs.some((tab) => tab.id === pane.tab)).map((pane) => ({
      address: pane.terminal, pane: pane.pane, tab: pane.tab, space: space?.id, pane_name: pane.name, title: pane.title, status: pane.status, program: pane.program
    }));
    const roots = listed.filter((agent) => agent.space === space?.id);
    const seen = new Set();
    const rows = [];
    const add = (item, tab, depth) => {
      if (seen.has(item.address)) return;
      const agent = listed.find((entry) => entry.address === item.address);
      if (agent && agent.space !== space?.id) return;
      seen.add(item.address);
      const tabId = agent?.tab ?? tab;
      rows.push({ item: agent ?? item, number: tabs.findIndex((entry) => entry.id === tabId) + 1, depth });
      for (const child of all.filter((entry) => entry.parent === item.address)) add(child, tabId, depth + 1);
    };
    for (const root of roots) add(root, root.tab, 0);
    return tabList(rows, theme(), this.visible)
      .track_focus(this.handle)
      .on_key_down((event, cx) => {
        cx.stop_propagation();
        if (this.closing) return;
        const mods = event.modifiers ?? {};
        const key = mods.control || mods.alt || mods.platform ? "" :
          ["tab", "shift-tab", "left", "right", "up", "down"].includes(event.keystroke)
            ? event.keystroke : event.key_char || event.keystroke;
        if (event.key !== "escape") this.restoreOrigin = false;
        let action = /^[1-9]$/.test(key) ? ["tab.select", { index: Number(key) }] : bindings[key];
        if ([",", "X", "Q"].includes(key)) {
          const target = focused();
          const id = key === "," ? target?.tab : key === "X" ? target?.pane : target?.space;
          action = id ? [action[0], { [key === "X" ? "pane" : "id"]: id }] : undefined;
        }
        if (action?.[2]) {
          run(action[0], action[1]);
          const generation = ++this.repeat;
          cx.timer.after(2000, (cx) => {
            if (!this.closing && this.repeat === generation) this.dismiss(cx);
          });
        } else {
          this.dismiss(cx, action);
        }
      });
  }

  close() {
    const current = focused();
    if (this.restoreOrigin && this.origin && current?.pane === this.origin.pane && current.tab === this.origin.tab && panes().some(p => p.pane === current.pane && p.mod === "sekai")) {
      setShared("sekai.focusRequest", { id: `${Date.now()}-${Math.random()}`, ...this.origin, expires: Date.now() + 1000 });
    }
  }

  dismiss(cx, action) {
    this.closing = true;
    this.visible = false;
    cx.notify();
    const overlay = props().overlay;
    cx.timer.after(FADE_MS + 32, () => {
      closeOverlay(overlay);
      if (action) run(action[0], action[1] ?? {});
    });
  }
}
