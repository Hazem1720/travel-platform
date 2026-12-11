import { NativeSelect } from "@/components/common/native-select";

/**
 * A 24-hour time ("14:00") picked from a list (GEN-17, F28). The browser's
 * own time input follows the computer's locale, so in an English (US) setup
 * it showed "02:00 PM" while the rest of the site writes 24-hour times.
 * A time already saved off the list (09:10) is kept as an option.
 */
export function TimeSelect({
  value,
  onChange,
  step = 30,
  emptyLabel,
  ...props
}: Omit<React.ComponentProps<typeof NativeSelect>, "onChange" | "value"> & {
  value: string;
  onChange: (value: string) => void;
  /** Minutes between options. */
  step?: number;
  /** When set, a first "no time" option with this label (value ""). */
  emptyLabel?: string;
}) {
  const times: string[] = [];
  for (let m = 0; m < 24 * 60; m += step) {
    times.push(
      `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`,
    );
  }
  if (value && !times.includes(value)) times.push(value);
  times.sort();

  return (
    <NativeSelect
      {...props}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
      {times.map((t) => (
        <option key={t} value={t}>
          {t}
        </option>
      ))}
    </NativeSelect>
  );
}
