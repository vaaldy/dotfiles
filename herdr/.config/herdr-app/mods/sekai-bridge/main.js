import { View, div } from "gpui-kit";
import { closeOverlay, focused, props, setShared, shared } from "herdr";

export default class SekaiBridge extends View {
  init(_props, cx) {
    const origin = focused();
    const overlay = shared("sekai.terminalOverlay");
    const changes = shared("sekai.changesOverlay");
    const world = shared("sekai.worldContext");
    const embedded = overlay?.id && overlay?.session && origin?.space === overlay.worldId &&
      (overlay.isLayout ? (origin?.terminal === overlay.terminal || origin?.pane == null) : (origin?.tab === overlay.tab &&
      ((origin?.terminal && origin.pane == null && origin.terminal === overlay.terminal) || (origin?.pane && origin.pane === overlay.pane))));
    const viewingChanges = changes?.id && changes?.session && origin?.pane === changes.pane && origin?.tab === changes.tab && origin?.space === changes.worldId;
    const context = viewingChanges ? { ...changes, fromSession: null, fromChangesSession: changes.session } : embedded ? { ...overlay, fromSession: overlay.session } :
      world?.instanceId && origin?.space === world.worldId && (world.isLayout || (origin?.pane === world.pane && origin?.tab === world.tab)) ? { ...world, fromSession: null } : null;
    cx.timer.after(0, () => {
      closeOverlay(props().overlay);
      if (context) setShared("sekai.portalRequest", { id: `${Date.now()}-${Math.random()}`, instanceId: context.instanceId, isLayout: Boolean(context.isLayout), pane: context.pane, tab: context.tab, worldId: context.worldId, fromSession: context.fromSession, ...(context.fromChangesSession ? { fromChangesSession: context.fromChangesSession } : {}), action: "picker", expires: Date.now() + 2000 });
    });
  }

  render() { return div(); }
}
