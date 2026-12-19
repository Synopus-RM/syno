"use client";
// The narration language, each shown in its own script. Astryx's segmented
// control suits up to four languages; for more, use Astryx's Selector.
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { voice } from "@/voice.config";

export function LanguageSwitch({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  return (
    <SegmentedControl label="Narration language" value={value} onChange={onChange}>
      {voice.languages.map((l) => (
        <SegmentedControlItem key={l.code} value={l.code} label={l.label} />
      ))}
    </SegmentedControl>
  );
}
