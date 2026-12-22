"use client";

import React, { useEffect, useRef, useState } from "react";
import { InputAdornment, Box, SxProps, Theme, IconButton, Tooltip } from "@mui/material";
import { StyledTextField } from "./style";
import KeyboardOutlinedIcon from "@mui/icons-material/KeyboardOutlined";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import DoneIcon from "@mui/icons-material/MobileFriendly";
import PhoneNumberKeypad from "./PhoneNumberKeypad";

interface PhoneNumberInputProps {
  name: string;
  defaultValue: string;
  onChange: (value: string) => void;
  size?: "small" | "medium";
  compact?: boolean;
  sx?: SxProps<Theme>;
}

function stripPhoneDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("98") && digits.length >= 12) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  // فقط موبایل ایران: باید با ۹ شروع شود
  if (digits.length > 0 && digits[0] !== "9") {
    const nineAt = digits.indexOf("9");
    digits = nineAt >= 0 ? digits.slice(nineAt) : "";
  }
  return digits.slice(0, 10);
}

function toParentPhone(digits: string): string {
  return digits ? `0${digits}` : "";
}

const PhoneNumberInput: React.FC<PhoneNumberInputProps> = ({
  name,
  defaultValue,
  onChange,
  size = "medium",
  compact = false,
  sx,
}) => {
  const [digits, setDigits] = useState(() => stripPhoneDigits(defaultValue));
  const [complete, setComplete] = useState(() => {
    const d = stripPhoneDigits(defaultValue);
    return d.length >= 10 && d.startsWith("9");
  });
  const [keypadOpen, setKeypadOpen] = useState(false);
  const focusedRef = useRef(false);
  const digitsRef = useRef(digits);
  const parentNotifyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  digitsRef.current = digits;

  // همگام‌سازی فقط وقتی فوکوس نداریم (مثلاً تعویض سبد) تا تایپ پشت رندر سنگین والد نماند
  useEffect(() => {
    if (focusedRef.current) return;
    const next = stripPhoneDigits(defaultValue);
    digitsRef.current = next;
    setDigits(next);
    setComplete(next.length >= 10 && next.startsWith("9"));
  }, [defaultValue]);

  useEffect(() => {
    return () => {
      if (parentNotifyTimerRef.current) clearTimeout(parentNotifyTimerRef.current);
    };
  }, []);

  const notifyParent = (nextDigits: string, immediate: boolean) => {
    const payload = toParentPhone(nextDigits);
    if (parentNotifyTimerRef.current) {
      clearTimeout(parentNotifyTimerRef.current);
      parentNotifyTimerRef.current = null;
    }
    if (immediate) {
      onChangeRef.current(payload);
      return;
    }
    parentNotifyTimerRef.current = setTimeout(() => {
      parentNotifyTimerRef.current = null;
      onChangeRef.current(payload);
    }, 180);
  };

  const emitChange = (raw: string) => {
    const trimmed = stripPhoneDigits(raw);
    const isComplete = trimmed.length >= 10 && trimmed.startsWith("9");
    digitsRef.current = trimmed;
    setDigits(trimmed);
    setComplete(isComplete);
    // هنگام تایپ ناقص، آپدیت والد را کوتاه debounce کن تا صفحه فروش هنگ نکند
    notifyParent(trimmed, isComplete || trimmed.length === 0);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    emitChange(e.target.value);
  };

  const openKeypad = () => setKeypadOpen(true);

  const keyboardButton = (
    <Tooltip title="صفحه‌کلید لمسی">
      <IconButton
        size="small"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          openKeypad();
        }}
        sx={{
          p: compact ? "2px" : "4px",
          color: "var(--admin-accent, #ff9100)",
        }}
        aria-label="صفحه‌کلید شماره تلفن"
      >
        <KeyboardOutlinedIcon sx={{ fontSize: compact ? 16 : 22 }} />
      </IconButton>
    </Tooltip>
  );

  const phoneIcon = (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: complete ? "#1abf0b" : "var(--admin-text-muted, #888)",
        flexShrink: 0,
        ...(compact
          ? { width: 20, height: 20, mr: -0.25 }
          : { p: "4px" }),
      }}
      aria-hidden
    >
      {complete ? (
        <DoneIcon sx={{ fontSize: compact ? 15 : 24 }} />
      ) : (
        <SmartphoneIcon sx={{ fontSize: compact ? 15 : 24 }} />
      )}
    </Box>
  );

  return (
    <>
      <Box sx={{ display: "flex", width: "100%" }}>
        <StyledTextField
          placeholder={compact ? "09..." : "912..."}
          variant="outlined"
          size={size}
          onChange={handleInputChange}
          onFocus={() => {
            focusedRef.current = true;
          }}
          onBlur={() => {
            focusedRef.current = false;
            if (parentNotifyTimerRef.current) {
              clearTimeout(parentNotifyTimerRef.current);
              parentNotifyTimerRef.current = null;
            }
            onChangeRef.current(toParentPhone(digitsRef.current));
          }}
          name={name}
          value={digits}
          fullWidth
          sx={sx}
          InputProps={{
            startAdornment: (
              <InputAdornment
                position="start"
                sx={{
                  ml: compact ? 0 : undefined,
                  mr: compact ? 0.25 : undefined,
                }}
              >
                {phoneIcon}
              </InputAdornment>
            ),
            endAdornment: compact ? (
              <InputAdornment position="end" sx={{ ml: 0.25 }}>
                {keyboardButton}
              </InputAdornment>
            ) : (
              <InputAdornment position="end">
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
                  {keyboardButton}
                  <Box component="span" sx={{ display: "flex", alignItems: "center" }}>
                    <Box
                      component="span"
                      sx={{
                        height: "24px",
                        width: "2px",
                        backgroundColor: "var(--admin-accent, #ff9100)",
                      }}
                    />
                    <Box
                      component="span"
                      sx={{
                        direction: "ltr",
                        px: "12px",
                        color: "var(--admin-accent, #ff9100)",
                      }}
                    >
                      +98
                    </Box>
                  </Box>
                </Box>
              </InputAdornment>
            ),
            inputProps: {
              inputMode: "numeric",
              maxLength: 10,
              autoComplete: "tel-national",
              style: {
                direction: "ltr",
                textAlign: "left",
                paddingLeft: compact ? "2px" : "15px",
                paddingRight: compact ? "2px" : undefined,
                color: "var(--admin-text, #ff9100)",
                cursor: "text",
              },
            },
          }}
        />
      </Box>

      <PhoneNumberKeypad
        open={keypadOpen}
        value={digits}
        onClose={() => setKeypadOpen(false)}
        onChange={emitChange}
      />
    </>
  );
};

export default PhoneNumberInput;
