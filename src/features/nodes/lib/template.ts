import Handlebars from "handlebars";

Handlebars.registerHelper("json", (context) => {
  return new Handlebars.SafeString(JSON.stringify(context ?? null, null, 2));
});

/** Render a {{handlebars}} template against the workflow context (no HTML escaping). */
export const renderTemplate = (
  template: string | undefined,
  context: Record<string, unknown>,
): string => {
  if (!template) {
    return "";
  }
  return Handlebars.compile(template, { noEscape: true })(context);
};
