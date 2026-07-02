import type { FieldDef } from "./types";

/** Produce the initial value for a single field definition. */
export function defaultForField(field: FieldDef): unknown {
  switch (field.type) {
    case "number":
      return field.default ?? 0;
    case "string":
      return field.default ?? "";
    case "boolean":
      return field.default ?? false;
    case "color":
      return field.default ?? "#ffffff";
    case "enum":
      return field.default ?? field.options?.[0] ?? "";
    case "object":
      return initValues(field.fields ?? []);
    case "array":
      return Array.isArray(field.default) ? field.default : [];
  }
}

/** Build a full `values` object from a list of field definitions. */
export function initValues(fields: FieldDef[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of fields) out[field.name] = defaultForField(field);
  return out;
}

/**
 * Reconcile an existing node's `values` against a (possibly edited) field list:
 * keep values whose field still exists, fill defaults for new fields, drop removed
 * ones. Recurses into `object` fields. Used when a node type is edited in place.
 */
export function reconcileValues(
  fields: FieldDef[],
  old: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    const prev = old?.[field.name];
    if (field.type === "object") {
      const prevObj = prev && typeof prev === "object" ? (prev as Record<string, unknown>) : {};
      out[field.name] = reconcileValues(field.fields ?? [], prevObj);
    } else if (prev !== undefined) {
      out[field.name] = prev;
    } else {
      out[field.name] = defaultForField(field);
    }
  }
  return out;
}

/** Default value for one array item, based on its primitive item type. */
export function defaultForItem(itemType: FieldDef["itemType"]): unknown {
  switch (itemType) {
    case "number":
      return 0;
    case "boolean":
      return false;
    case "color":
      return "#ffffff";
    case "string":
    case "enum":
    default:
      return "";
  }
}
