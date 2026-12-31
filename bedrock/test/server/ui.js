// Stands in for the windows a simulated player cannot click: takes the first button, but never takes an attachment off again.
export class ActionFormData {
  first;
  title() { return this; }
  body() { return this; }
  button(text) { this.first ??= text; return this; }
  show() { return Promise.resolve(String(this.first).startsWith("Take off") ? { canceled: true } : { canceled: false, selection: 0 }); }
}
