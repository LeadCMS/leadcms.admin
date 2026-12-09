import { ReactNode } from "react";
import { EditProps } from "@components/generic-components/edit-components/common";
import { DateInput } from "@components/date-input";
import { toIsoOrNull } from "@utils/date";

// The generic form calls this as a function, so it must not use hooks itself: DateInput, which
// does, is rendered as its own element
export const DatetimeEdit = ({
  label,
  example,
  value,
  onChangeValue,
  disabled,
}: EditProps<Date>): ReactNode => {
  return (
    <div title={example}>
      <DateInput
        kind="field"
        label={label}
        format="L HH:mm"
        disabled={disabled}
        textField={{ size: "small", fullWidth: true }}
        value={toIsoOrNull(value)}
        onChange={(next) => onChangeValue(next ? new Date(next) : null)}
      />
    </div>
  );
};
