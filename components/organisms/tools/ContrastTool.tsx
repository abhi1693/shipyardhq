"use client"

import { useState } from "react"
import { Input } from "@/components/atoms/input"
import { contrastRatio } from "@/lib/tools/launch-copy"
import {
  ToolField,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
} from "./ToolWorkspaceUi"

export function ContrastTool() {
  const [text, setText] = useState("")
  const [background, setBackground] = useState("")
  const ratio = contrastRatio(text, background)
  const previewColor = (color: string) => "#" + color.trim().replace(/^#/, "")
  return (
    <div className="space-y-5">
      <ToolInputPanel>
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["Text color", text, setText, "#285e4e"],
              ["Background color", background, setBackground, "#ffffff"],
            ] as const
          ).map(([label, value, set, placeholder], i) => (
            <ToolField
              key={label}
              htmlFor={`contrast-${i}`}
              label={label}
              hint="Hex color"
            >
              <Input
                id={`contrast-${i}`}
                value={value}
                placeholder={placeholder}
                maxLength={7}
                spellCheck={false}
                onChange={(e) => set(e.target.value)}
              />
            </ToolField>
          ))}
        </div>
        {text && background && ratio == null && (
          <p role="status" className="mt-3 text-sm">
            Enter a three- or six-digit hex color in each field.
          </p>
        )}
      </ToolInputPanel>
      {ratio != null && (
        <ToolPanel id="contrast-result" title="Text contrast">
          <p className="tool-readout">{ratio.toFixed(2)}:1</p>
          <p
            className="my-4 rounded-lg border p-4"
            style={{
              color: previewColor(text),
              backgroundColor: previewColor(background),
            }}
          >
            Launch day is here. Explore the product.
          </p>
          <ul className="tool-result-list">
            {(
              [
                ["AA · Normal text", 4.5],
                ["AA · Large text", 3],
                ["AAA · Normal text", 7],
                ["AAA · Large text", 4.5],
              ] as const
            ).map(([label, minimum]) => (
              <li
                key={label}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  {label} · {minimum}:1
                </span>
                <ToolStatusBadge tone={ratio >= minimum ? "good" : "danger"}>
                  {ratio >= minimum ? "Pass" : "Fail"}
                </ToolStatusBadge>
              </li>
            ))}
          </ul>
        </ToolPanel>
      )}
    </div>
  )
}
