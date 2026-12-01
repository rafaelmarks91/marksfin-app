import { useState } from "react";

import { CATEGORY_ICON_GROUPS, CATEGORY_ICON_OPTIONS } from "./categoryIcons";

interface IconPickerProps {
  value: string;
  onChange: (icon: string) => void;
}

/** Pega o primeiro "caractere visível" (emoji com modificadores/ZWJ incluso). */
function firstGrapheme(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segment = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(trimmed);
    return segment[Symbol.iterator]().next().value?.segment ?? "";
  }
  return Array.from(trimmed)[0] ?? "";
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const [custom, setCustom] = useState(() => (CATEGORY_ICON_OPTIONS.includes(value) ? "" : value));

  return (
    <div className="icon-picker">
      <div className="icon-picker__scroll" role="radiogroup" aria-label="Ícone da categoria">
        {CATEGORY_ICON_GROUPS.map((group) => (
          <div key={group.label} className="icon-picker__group">
            <p className="icon-picker__group-label">{group.label}</p>
            <div className="icon-picker__grid">
              {group.icons.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  role="radio"
                  aria-checked={icon === value}
                  aria-label={icon}
                  className={
                    icon === value
                      ? "icon-picker__option icon-picker__option--active"
                      : "icon-picker__option"
                  }
                  onClick={() => {
                    setCustom("");
                    onChange(icon);
                  }}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <label className="icon-picker__custom">
        <span>Ou use outro emoji:</span>
        <input
          className="field__input icon-picker__custom-input"
          value={custom}
          placeholder="…"
          aria-label="Outro emoji"
          onChange={(event) => {
            const icon = firstGrapheme(event.target.value);
            setCustom(icon);
            if (icon) onChange(icon);
          }}
        />
      </label>
    </div>
  );
}
