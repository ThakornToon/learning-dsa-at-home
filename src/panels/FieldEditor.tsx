import type { FieldDef } from "../model/types";
import { defaultForItem } from "../model/defaults";

interface Props {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
}

/** Renders the right input control for one field, recursing for object/array. */
export default function FieldEditor({ field, value, onChange }: Props) {
  switch (field.type) {
    case "number":
      return (
        <input
          className="input"
          type="number"
          value={Number(value ?? 0)}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        />
      );

    case "string":
      return (
        <input
          className="input"
          type="text"
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "boolean":
      return (
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
      );

    case "color":
      return (
        <input
          type="color"
          value={String(value ?? "#ffffff")}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "enum":
      return (
        <select
          className="input"
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        >
          {(field.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );

    case "object": {
      const obj = (value ?? {}) as Record<string, unknown>;
      return (
        <fieldset className="field-object">
          {(field.fields ?? []).map((sub) => (
            <div className="field-row" key={sub.name}>
              <label className="field-row__label">{sub.name}</label>
              <FieldEditor
                field={sub}
                value={obj[sub.name]}
                onChange={(v) => onChange({ ...obj, [sub.name]: v })}
              />
            </div>
          ))}
        </fieldset>
      );
    }

    case "array": {
      const arr = Array.isArray(value) ? value : [];
      const itemType = field.itemType ?? "string";
      const itemField: FieldDef = { name: "item", type: itemType };
      return (
        <div className="field-array">
          {arr.map((item, i) => (
            <div className="field-array__row" key={i}>
              <FieldEditor
                field={itemField}
                value={item}
                onChange={(v) => {
                  const next = arr.slice();
                  next[i] = v;
                  onChange(next);
                }}
              />
              <button
                className="btn btn--icon"
                title="Remove"
                onClick={() => onChange(arr.filter((_, idx) => idx !== i))}
              >
                ×
              </button>
            </div>
          ))}
          <button
            className="btn btn--small"
            onClick={() => onChange([...arr, defaultForItem(itemType)])}
          >
            + Add item
          </button>
        </div>
      );
    }
  }
}
