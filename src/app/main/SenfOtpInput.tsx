"use client";

import { MuiOtpInput } from "mui-one-time-password-input";

export default function SenfOtpInput({
  value,
  onChange,
  onComplete,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete: (value: string) => void;
}) {
  return (
    <div className="senf-otp" dir="ltr">
      <MuiOtpInput
        value={value}
        onChange={onChange}
        length={5}
        onComplete={onComplete}
        autoFocus
        TextFieldsProps={{
          size: "medium",
          inputProps: {
            inputMode: "numeric",
            dir: "ltr",
            style: { textAlign: "center", direction: "ltr" },
          },
        }}
      />
    </div>
  );
}
