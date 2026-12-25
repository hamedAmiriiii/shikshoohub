"use client";

import { useEffect } from "react";

type ReactFiber = {
  memoizedProps?: Record<string, unknown> | null;
  pendingProps?: Record<string, unknown> | null;
  return?: ReactFiber | null;
};

function reactFiber(node: Element): ReactFiber | null {
  const key = Object.keys(node).find(
    (item) => item.startsWith("__reactFiber$") || item.startsWith("__reactInternalInstance$"),
  );
  return key ? ((node as unknown as Record<string, ReactFiber>)[key] ?? null) : null;
}

function pickerFlags(from: Element) {
  let range = false;
  let multiple = false;
  let fiber = reactFiber(from);
  while (fiber) {
    const props = fiber.memoizedProps || fiber.pendingProps;
    if (props && typeof props === "object") {
      if (props.range === true) range = true;
      if (props.multiple === true) multiple = true;
    }
    fiber = fiber.return ?? null;
  }
  return { range, multiple };
}

function isRangeCalendar(wrapper: Element) {
  if (pickerFlags(wrapper).range) return true;
  return Boolean(wrapper.querySelector(".rmdp-range, .start, .end"));
}

function findConfirmButton(wrapper: Element) {
  const buttons = Array.from(wrapper.querySelectorAll<HTMLButtonElement>(".rmdp-action-button"));
  return (
    buttons.find((button) => /تأیید|تایید|OK/i.test((button.textContent || "").trim())) ||
    buttons[buttons.length - 1] ||
    null
  );
}

function shouldIgnorePickerClick(target: HTMLElement, wrapper: Element) {
  if (target.closest(".rmdp-action-button, .rmdp-arrow-container, .rmdp-header, .rmdp-time-picker")) {
    return true;
  }
  if (wrapper.querySelector(".rmdp-time-picker")) return true;

  const monthPicker = target.closest(".rmdp-month-picker");
  if (monthPicker && !monthPicker.classList.contains("only")) return true;

  const yearPicker = target.closest(".rmdp-year-picker");
  if (yearPicker && !yearPicker.classList.contains("only")) return true;

  const day = target.closest(".rmdp-day");
  if (!day || day.classList.contains("rmdp-disabled") || day.classList.contains("rmdp-day-hidden")) {
    return true;
  }
  return false;
}

export default function MobileDatePickerAutoConfirm() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const wrapper = target.closest(".rmdp-wrapper.rmdp-mobile");
      if (!wrapper) return;
      if (shouldIgnorePickerClick(target, wrapper)) return;
      if (isRangeCalendar(wrapper) || pickerFlags(wrapper).multiple) return;

      window.setTimeout(() => {
        if (!document.body.contains(wrapper)) return;
        if (isRangeCalendar(wrapper) || pickerFlags(wrapper).multiple) return;
        findConfirmButton(wrapper)?.click();
      }, 30);
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
