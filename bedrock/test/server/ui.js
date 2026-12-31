// Stands in for the windows a simulated player cannot click: always takes the first button.
export class ActionFormData { title() { return this; } body() { return this; } button() { return this; } show() { return Promise.resolve({ canceled: false, selection: 0 }); } }
