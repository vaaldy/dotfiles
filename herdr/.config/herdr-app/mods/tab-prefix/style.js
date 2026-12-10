import { div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";

export const FADE_MS = 80;

function key(label, t) {
  return div().px(4).rounded(3).bg(t.raised).text_color(t.foreground).child(label);
}

export function tabList(rows, t, visible) {
  const listHeight = Math.min(Math.max(rows.length, 1) * 36, 144);
  return v_flex()
    .id("tab-prefix")
    .w_full()
    .h(visible ? listHeight + 96 : 0)
    .overflow_hidden()
    .transition("height", { duration: FADE_MS, easing: "ease-in-out" })
    .opacity(visible ? 1 : 0)
    .transition("opacity", { duration: FADE_MS, easing: "ease-in-out" })
    .child(v_flex().w_full().p(14).gap(8).rounded(8).bg(t.popover).text_size(13)
      .child(h_flex().items_center()
        .child(div().flex_1().font_semibold().text_color(t.foreground).child("Agents"))
        .child(div().text_size(11).text_color(t.dim).child("Esc to cancel")))
      .child(v_flex().id("tab-prefix-list").h(listHeight).overflow_y_scrollbar().gap(2)
        .when(rows.length === 0, (el) => el.child(div().text_color(t.dim).child("No agents in this space")))
        .children(rows.map(({ item, number, depth }) => {
          const program = item.program;
          const status = item.status === "error" ? "blocked" : item.status;
          const namedTab = item.tab_name && !/^\d+$/.test(item.tab_name) ? item.tab_name : null;
          const name = item.pane_name || item.name || namedTab || item.title || item.template || program?.name || item.address;
          return h_flex().id(`prefix-agent-${item.address}`).h(34).flex_none().pl(10 + Math.min(depth, 4) * 12).pr(10).gap(8).items_center().rounded(6)
            .when(item.focused, (el) => el.bg(t.raised))
            .child(div().w(20).text_color(number > 0 && number <= 9 ? t.accent : t.dim).child(number > 0 && number <= 9 ? String(number) : "–"))
            .when(Boolean(depth), (el) => el.child(div().text_color(t.dim).child("↳")))
            .when(Boolean(program?.icon), (el) => el.child(program.tint ? svg(program.icon).size(14).text_color(t.muted) : image(program.icon).size(14)))
            .child(div().flex_1().truncate().text_color(item.focused ? t.foreground : t.muted).child(name))
            .when(Boolean(status), (el) => el.child(div().size(7).rounded(4).bg(t[status] ?? t.dim)));
        })))
      .child(h_flex().items_center().gap(4).text_size(11).text_color(t.muted)
        .child(key(",", t)).child("rename").child(key("c", t)).child("new")
        .child(key("|", t)).child(key("-", t)).child("split"))
      .child(h_flex().items_center().gap(4).text_size(11).text_color(t.muted)
        .child(key("n", t)).child(key("p", t)).child("tabs")
        .child(key("Tab", t)).child("spaces").child(key("HJKL", t)).child("resize")));
}
